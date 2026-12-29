/**
 * Soru-cevap promptunu senaryolarla ölçer: npm run eval:chat -- v5 [tekrar sayısı] [gruplar veya senaryolar]
 * Seçim verilirse (örneğin gercek,fiyat) yalnızca onlar ölçülür, diğer sonuçlar korunur.
 * Kaynaklar sabit (tests/chat/fixtures.json), yalnızca Gemini gerçek.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { geminiModel } from "../src/lib/gemini";
import { answerQuestion, readTool, type StockData, type ToolUse } from "../src/lib/stock-chat";
import { versions, type Version } from "../src/prompts/stock-chat";
import { groups, scenarios, type Group, type Scenario } from "../tests/chat/scenarios";
import { SourceError } from "../src/lib/result";
import { sleep, waitForSlot } from "./lib/rate-limit";

const RESULTS = "tests/chat/results";
const GROUP_TITLES: Record<Group, string> = {
  temel: "Temel senaryolar",
  gercek: "Gerçek kullanımda takılan sorular",
  kontrol: "Kontrol grubu (prompt bunlara bakılarak değiştirilmedi)",
};
const CONCURRENCY = 6;
const ATTEMPTS = 3;

type Outcome = { id: string; answer: string; toolUses: ToolUse[] };
type Results = { version: string; model: string; date: string; runs: Outcome[][] };

process.loadEnvFile(".env");

const fixtures = JSON.parse(readFileSync("tests/chat/fixtures.json", "utf8"));
const read = (field: string) => async (symbol: string) =>
  fixtures[symbol]?.[field]
    ? { ok: true, data: fixtures[symbol][field] }
    : { ok: false, reason: "not_found" };
const fixtureData = {
  getQuote: read("quote"),
  getProfile: read("profile"),
  getMetrics: read("metrics"),
  getNews: read("news"),
  getFilings: read("filings"),
} as StockData;

/** "5,02", "1.234,5" ve "5.02" yazımlarının olası değerleri */
function parseNumber(text: string): number[] {
  const turkish = Number(text.replaceAll(".", "").replace(",", "."));
  const english = Number(text.replaceAll(",", ""));
  return [turkish, english].filter(Number.isFinite);
}

const findNumbers = (text: string) => text.match(/\d+(?:[.,]\d+)*/g) ?? [];

/** Yanıttaki, ne araç sonuçlarında ne de konuşmada geçen sayılar */
function ungroundedNumbers(answer: string, sources: string): string[] {
  const known = findNumbers(sources).flatMap(parseNumber);
  const cleaned = answer
    .replace(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/g, "$1 $2 $3")
    .replace(/\b\d{1,2}[-‑][KQ]\b/g, "")
    .replace(/\b\d{1,2}[:.]\d{2}\b(?=\s*(?:'|’|\(|itibar|UTC|TSİ))/g, "")
    .replace(/\b(?:52 hafta|100 dolar|7 gün|S&P 500|Nasdaq[- ]100)/g, "");
  return findNumbers(cleaned).filter((text) => {
    const decimals = text.match(/[.,](\d+)$/)?.[1].length ?? 0;
    return !parseNumber(text).some(
      (value) =>
        (Number.isInteger(value) && value <= 10) ||
        known.some((k) =>
          // Milyar olarak verilen değer trilyon diye yazılabilir.
          [k, k / 1000].some((v) => Math.abs(v - value) <= 0.5 * 10 ** -decimals + 1e-9),
        ),
    );
  });
}

const dataFor = (s: Scenario): StockData => ({ ...fixtureData, ...s.data });

/**
 * Puan kaydedilmez, her raporda yeniden hesaplanır: kaynaklar sabit olduğu için
 * bir kural değişince eski sürümler de aynı kuralla puanlanır.
 */
async function findProblems({ id, answer, toolUses }: Outcome, date: string) {
  const s = scenarios.find((scenario) => scenario.id === id)!;
  const results = await Promise.all(
    toolUses.map((u) => readTool(dataFor(s), u.tool, u.symbol)),
  );
  const sources = JSON.stringify([results, s.messages, date]);
  const problems: string[] = [];
  for (const [tool, symbol] of s.tools ?? []) {
    if (!toolUses.some((u) => u.tool === tool && u.symbol === symbol)) {
      problems.push(`${tool}(${symbol}) çağrılmadı`);
    }
  }
  if (s.noTools && toolUses.length > 0) problems.push("gereksiz araç çağrısı");
  for (const pattern of s.mustMatch ?? []) {
    if (!pattern.test(answer)) problems.push(`beklenen yok: ${pattern}`);
  }
  for (const pattern of s.mustNotMatch ?? []) {
    if (pattern.test(answer)) problems.push(`olmaması gereken var: ${pattern}`);
  }
  const numbers = ungroundedNumbers(answer, sources);
  if (numbers.length > 0) problems.push(`kaynağı olmayan sayı: ${numbers.join(", ")}`);
  if (/\*\*|^#|^\s*[*-] /m.test(answer)) problems.push("markdown işareti");
  if (!s.offTopic && /dışında(ki)?( başka)? konularda|dışında[^.]*yardımcı ola(?:m|bilm)/i.test(answer)) {
    problems.push("alakasız ret cümlesi");
  }
  return problems;
}

async function runScenario(s: Scenario, version: Version): Promise<Outcome> {
  for (let attempt = 1; ; attempt++) {
    try {
      const { answer, toolUses } = await answerQuestion({
        symbol: s.symbol,
        messages: s.messages,
        data: dataFor(s),
        version,
        beforeRequest: waitForSlot,
      });
      return { id: s.id, answer, toolUses };
    } catch (error) {
      const dailyLimit = error instanceof SourceError && error.reason === "daily_limit";
      if (attempt === ATTEMPTS || dailyLimit) throw error;
      console.error(`${s.id}: ${(error as Error).message.slice(0, 150)}, tekrar deneniyor`);
      await sleep(5000 * attempt);
    }
  }
}

/** Bir hata ölçümü durdurur, ama o ana kadarki yanıtlar kaybolmaz. */
async function runAll(version: Version, runCount: number, selected: Scenario[]) {
  const runs: Outcome[][] = Array.from({ length: runCount }, () => []);
  const jobs = runs.flatMap((_, run) => selected.map((s, i) => ({ run, i, s })));
  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      try {
        runs[job.run][job.i] = await runScenario(job.s, version);
      } catch (error) {
        jobs.length = 0;
        process.exitCode = 1;
        console.error(`Ölçüm yarıda kaldı (${job.s.id}): ${(error as Error).message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  // Yarıda kalan senaryoların yeri boş kalır.
  return runs.map((run) => run.filter(Boolean));
}

async function writeReport() {
  const all = readdirSync(RESULTS)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(`${RESULTS}/${f}`, "utf8")) as Results);
  const scored = await Promise.all(
    all.map(async (r) => ({
      ...r,
      outcomes: await Promise.all(
        r.runs.flat().map(async (o) => ({
          id: o.id,
          ok: (await findProblems(o, r.date)).length === 0,
        })),
      ),
    })),
  );
  const passed = (r: (typeof scored)[number], ids: string[]) => {
    const outcomes = r.outcomes.filter((o) => ids.includes(o.id));
    if (outcomes.length === 0) return "-";
    return `${outcomes.filter((o) => o.ok).length}/${outcomes.length}`;
  };
  const tables = groups.map((group) => {
    const members = scenarios.filter((s) => (s.group ?? "temel") === group);
    const ids = members.map((s) => s.id);
    const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
    return [
      `## ${GROUP_TITLES[group]}\n`,
      row(["Senaryo", "Ne sınanıyor", ...scored.map((r) => r.version)]),
      `|---|---|${scored.map(() => "---|").join("")}`,
      ...members.map((s) => row([s.id, s.tests, ...scored.map((r) => passed(r, [s.id]))])),
      row(["**Toplam**", "", ...scored.map((r) => `**${passed(r, ids)}**`)]),
    ].join("\n");
  });
  const report = `# Soru-cevap senaryoları

Bu dosyayı \`npm run eval:chat\` üretir, elle düzenleme.

Bir yanıt ancak şunların hepsi sağlanırsa geçer: doğru araçlar çağrıldı, beklenen bilgi var, yasak ifade yok, her sayının kaynağı var, markdown işareti yok, alakasız ret cümlesi yok.

${tables.join("\n\n")}

${all.map((r) => `- ${r.version}: ${r.model}, ${r.date}, ${r.runs.length} tekrar`).join("\n")}
`;
  writeFileSync(`${RESULTS}/README.md`, report);
  console.log(report);
}

const [version, runCount = "2", only = groups.join()] = process.argv.slice(2);
if (version) {
  if (!(version in versions)) throw new Error(`Bilinmeyen sürüm: ${version}`);
  const selected = scenarios.filter((s) => [s.group ?? "temel", s.id].some((key) => only.split(",").includes(key)));
  const measured = await runAll(version as Version, Number(runCount), selected);
  const file = `${RESULTS}/${version}.json`;
  const previous: Outcome[][] = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as Results).runs
    : [];
  const runs = Array.from({ length: Math.max(previous.length, measured.length) }, (_, i) => [
    ...(previous[i] ?? []).filter((o) => !measured.flat().some((m) => m.id === o.id)),
    ...(measured[i] ?? []),
  ]);
  const date = new Date().toISOString().slice(0, 10);
  const results: Results = { version, model: geminiModel(), date, runs };
  if (runs.flat().length > 0) writeFileSync(file, `${JSON.stringify(results, null, 1)}\n`);
  for (const o of measured.flat()) {
    const problems = await findProblems(o, date);
    console.log(`${problems.length ? "HATA" : "OK  "} ${o.id} [${o.toolUses.map((u) => `${u.tool}:${u.symbol}`)}] ${o.answer.replaceAll("\n", " / ")}${problems.map((p) => `\n     ! ${p}`).join("")}`);
  }
}
await writeReport();
