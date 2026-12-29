/** Haber analizini gerçek haberlerle dener: npm run try:news -- TSLA [v1] */
import { analyzeNews } from "../src/lib/analyze-news";
import { fetchNews, fetchProfile } from "../src/lib/finnhub";
import { activeVersion, versions, type Version } from "../src/prompts/news-analysis";

process.loadEnvFile(".env");

const [symbol = "AAPL", version = activeVersion] = process.argv.slice(2);
if (!(version in versions)) throw new Error(`Bilinmeyen sürüm: ${version}`);

const [{ name }, news] = await Promise.all([fetchProfile(symbol), fetchNews(symbol)]);
const start = performance.now();
const analysis = await analyzeNews(`${name} (${symbol})`, news, version as Version);
console.log(`${symbol} ${version}: ${((performance.now() - start) / 1000).toFixed(1)} sn\n`);
analysis.forEach((a, i) => {
  console.log(`${news[i].headline}\n  ${a.relevance} / ${a.impact}\n  ${a.summary}\n  ${a.reason}\n`);
});
