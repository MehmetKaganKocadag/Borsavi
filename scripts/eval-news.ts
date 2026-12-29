/**
 * Bir prompt sürümünü test setinde ölçer: npm run eval -- v1 [tekrar sayısı] [ilk | bagimsiz]
 * Ham yanıtlar ve karşılaştırma tests/news/results veya results-bagimsiz klasörüne yazılır.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { analyzeNews } from "../src/lib/analyze-news";
import { geminiModel } from "../src/lib/gemini";
import { datasetSchema, isSetName, SETS, type Label } from "../src/lib/labels";
import { versions, type Version } from "../src/prompts/news-analysis";
import type { NewsAnalysis } from "../src/prompts/news-analysis/schema";
import { sleep, waitForSlot } from "./lib/rate-limit";

const [version, runCount = "3", set = "ilk"] = process.argv.slice(2);
if (!isSetName(set)) throw new Error(`Bilinmeyen set: ${set}`);
const independent = set === "bagimsiz";
const RESULTS = independent ? "tests/news/results-bagimsiz" : "tests/news/results";
mkdirSync(RESULTS, { recursive: true });
const CONCURRENCY = 4;
const ATTEMPTS = 3;
/** Promptlar yalnızca bu şirketlerdeki hatalara bakılarak geliştirilir. */
const DEV = new Set(["AAPL", "NVDA", "PFE", "NKE"]);

type Run = Record<string, NewsAnalysis>;
type Results = { version: string; model: string; date: string; runs: Run[] };

if (existsSync(".env")) process.loadEnvFile(".env");

const dataset = datasetSchema
  .parse(JSON.parse(readFileSync(`tests/news/${SETS[set].file}`, "utf8")))
  .map((item) => {
    if (!item.label) throw new Error(`${item.id} henüz etiketlenmemiş`);
    return { ...item, label: item.label, dev: !independent && DEV.has(item.id.split("-")[0]) };
  });

async function runAll(version: Version, runCount: number): Promise<Run[]> {
  const runs: Run[] = Array.from({ length: runCount }, () => ({}));
  const companies = [...new Set(dataset.map((i) => i.company))];
  const jobs = runs.flatMap((run) => companies.map((company) => ({ run, company })));

  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { run, company } = job;
      const news = dataset.filter((i) => i.company === company);
      for (let attempt = 1; ; attempt++) {
        try {
          await waitForSlot();
          const answers = await analyzeNews(company, news, version);
          news.forEach((item, i) => (run[item.id] = answers[i]));
          break;
        } catch (error) {
          if (attempt === ATTEMPTS) throw error;
          console.error(`${company}: ${(error as Error).message.slice(0, 150)}, tekrar deneniyor`);
          await sleep(5000 * attempt);
        }
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return runs;
}

type Item = (typeof dataset)[number];
const CHECKS = {
  İlgi: (a: Label, b: Label) => a.relevance === b.relevance,
  Etki: (a: Label, b: Label) => a.impact === b.impact,
  "İkisi birden": (a: Label, b: Label) =>
    a.relevance === b.relevance && a.impact === b.impact,
};

function score(runs: Run[], items: Item[], check: (a: Label, b: Label) => boolean) {
  const perRun = runs.map(
    (run) => (100 * items.filter((i) => check(run[i.id], i.label)).length) / items.length,
  );
  const mean = perRun.reduce((a, b) => a + b, 0) / perRun.length;
  return `%${mean.toFixed(0)} (${Math.min(...perRun).toFixed(0)}-${Math.max(...perRun).toFixed(0)})`;
}

function consistency(runs: Run[]) {
  const same = dataset.filter((i) =>
    runs.every((run) => CHECKS["İkisi birden"](run[i.id], runs[0][i.id])),
  );
  return `%${((100 * same.length) / dataset.length).toFixed(0)}`;
}

/** Her habere en sık etiketi veren biri kaç alırdı? Modelin bunu geçmesi gerekir. */
function baseline(items: Item[]) {
  const counts = new Map<string, number>();
  for (const { label } of items) {
    const key = `${label.relevance}/${label.impact}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const [key, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
  return `%${((100 * count) / items.length).toFixed(0)} (hepsine ${key} demek)`;
}

const INTRO = independent
  ? `Haberler promptlar bittikten sonra rastgele seçildi ve insan tarafından taslaksız etiketlendi. ${dataset.length} haber var, yani 1 haber ${(100 / dataset.length).toFixed(0)} puan eder.

Karşılaştırma için, iki etiketi birden doğru bilmede en basit yöntem: ${baseline(dataset)}.`
  : `Promptlar yalnızca Geliştirme grubundaki (${[...DEV].join(", ")}) hatalara bakılarak yazılır. Test grubu tam bağımsız değildir: haberleri seçen ve promptları yazan aynı kişi, yani Claude. Ayrıntısı docs/prompt-gelistirme.md dosyasında. Her grupta 20 haber var, yani 1 haber 5 puan eder.`;

function writeReport() {
  const all = readdirSync(RESULTS)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(`${RESULTS}/${f}`, "utf8")) as Results);
  const groups: [string, Item[]][] = independent
    ? [["Bağımsız", dataset]]
    : [
        ["Geliştirme", dataset.filter((i) => i.dev)],
        ["Test", dataset.filter((i) => !i.dev)],
      ];
  const rows = all.flatMap(({ version, runs }) =>
    groups.map(
      ([name, items]) =>
        `| ${version} | ${name} | ${Object.values(CHECKS)
          .map((check) => score(runs, items, check))
          .join(" | ")} |`,
    ),
  );
  const report = `# Prompt sürümlerinin karşılaştırması

Bu dosyayı \`npm run eval\` üretir, elle düzenleme.

Doğruluk, insan onaylı etiketlere göre ortalama; parantez içinde en düşük ve en yüksek çalıştırma.
${INTRO}

| Sürüm | Grup | ${Object.keys(CHECKS).join(" | ")} |
|---|---|---|---|---|
${rows.join("\n")}

| Sürüm | Model | Tarih | Tekrar | Her tekrarda aynı yanıt |
|---|---|---|---|---|
${all.map((r) => `| ${r.version} | ${r.model} | ${r.date} | ${r.runs.length} | ${consistency(r.runs)} |`).join("\n")}
`;
  writeFileSync(`${RESULTS}/README.md`, report);
  console.log(report);
}

/** Test grubunun hataları bilerek gösterilmez; yoksa prompt ona göre yazılmış olur. */
function printDevErrors(runs: Run[]) {
  for (const item of dataset.filter((i) => i.dev)) {
    const wrong = runs.map((r) => r[item.id]).filter((a) => !CHECKS["İkisi birden"](a, item.label));
    if (wrong.length === 0) continue;
    console.log(
      `${wrong.length}/${runs.length} hatalı: ${item.headline}\n  doğru ${item.label.relevance}/${item.label.impact}, model ${wrong.map((a) => `${a.relevance}/${a.impact}`).join(", ")}\n  ${wrong[0].reason}`,
    );
  }
}

if (!version) {
  writeReport();
} else {
  if (!(version in versions)) throw new Error(`Bilinmeyen sürüm: ${version}`);
  const runs = await runAll(version as Version, Number(runCount));
  const date = new Date().toISOString().slice(0, 10);
  const results: Results = { version, model: geminiModel(), date, runs };
  writeFileSync(`${RESULTS}/${version}.json`, `${JSON.stringify(results, null, 1)}\n`);
  writeReport();
  printDevErrors(runs);
}
