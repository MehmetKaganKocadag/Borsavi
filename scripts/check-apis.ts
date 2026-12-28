/** Dış servisleri gerçek isteklerle dener: npm run check:api */
import { existsSync } from "node:fs";
import { z } from "zod";
import { fetchMetrics, fetchNews, fetchProfile, fetchQuote } from "../src/lib/finnhub";
import { geminiModel, generateStructured } from "../src/lib/gemini";
import { SourceError } from "../src/lib/result";
import { fetchFilings } from "../src/lib/sec";

if (existsSync(".env")) process.loadEnvFile(".env");

const checks: [string, () => Promise<string>][] = [
  ["Finnhub fiyat", async () => `AAPL ${(await fetchQuote("AAPL")).price} USD`],
  ["Finnhub profil", async () => (await fetchProfile("AAPL")).name],
  ["Finnhub oranlar", async () => JSON.stringify(await fetchMetrics("AAPL"))],
  ["Finnhub haber", async () => `${(await fetchNews("AAPL")).length} haber`],
  [
    "SEC bildirim",
    async () => {
      const filings = await fetchFilings("AAPL");
      return `${filings.length} bildirim, son: ${filings[0]?.form} ${filings[0]?.filedAt}`;
    },
  ],
  ["SEC sembol listesi", async () => `KO: ${(await fetchFilings("KO")).length} bildirim`],
  [
    `Gemini (${geminiModel()})`,
    async () => {
      const answer = await generateStructured({
        system: "Yalnızca istenen alanları doldur.",
        input: "Apple'ın borsa sembolü nedir?",
        schema: z.object({ symbol: z.string() }),
      });
      return JSON.stringify(answer);
    },
  ],
];

const lines = await Promise.all(
  checks.map(async ([name, run]) => {
    const start = performance.now();
    try {
      const detail = await run();
      const seconds = ((performance.now() - start) / 1000).toFixed(1);
      return `OK      ${name} (${seconds} sn): ${detail}`;
    } catch (error) {
      if (error instanceof SourceError && error.reason === "missing_key") {
        return `ATLANDI ${name}: ${error.message}`;
      }
      process.exitCode = 1;
      return `HATA    ${name}: ${error instanceof Error ? error.message : error}`;
    }
  }),
);
console.log(lines.join("\n"));
