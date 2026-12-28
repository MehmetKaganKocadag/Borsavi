/**
 * Bağımsız haber test setini oluşturur: npm run make:set
 * Haberler rastgele seçilir ve ekrana yazılmaz; promptu geliştiren kimse onları önceden görmesin.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fetchNews, fetchProfile } from "../src/lib/finnhub";
import { datasetSchema } from "../src/lib/labels";

const FILE = "tests/news/independent.json";
/** İlk sette olmayan, farklı sektörlerden şirketler */
const SYMBOLS = ["MSFT", "DIS", "WMT", "GM", "UNH"];
const PER_COMPANY = 4;
const DAYS = 14;
const SEED = 20261228;

if (existsSync(FILE)) throw new Error(`${FILE} zaten var, etiketler silinmesin diye durduruldu`);
process.loadEnvFile(".env");

/** Mulberry32: aynı tohum aynı sırayı verir. */
function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const random = randomFrom(SEED);
const seen = new Set(
  datasetSchema
    .parse(JSON.parse(readFileSync("tests/news/dataset.json", "utf8")))
    .map((item) => item.headline),
);

const sources = await Promise.all(
  SYMBOLS.map(async (symbol) => {
    const [profile, news] = await Promise.all([
      fetchProfile(symbol),
      fetchNews(symbol, DAYS, Infinity),
    ]);
    return { symbol, profile, news };
  }),
);

const items = sources.flatMap(({ symbol, profile, news }) => {
  const pool = news.filter((n) => !seen.has(n.headline));
  const picked = [];
  while (picked.length < PER_COMPANY && pool.length > 0) {
    const [item] = pool.splice(Math.floor(random() * pool.length), 1);
    if (seen.has(item.headline)) continue;
    seen.add(item.headline);
    picked.push({
      id: `${symbol}-${item.id}`,
      company: `${profile.name} (${symbol})`,
      headline: item.headline,
      summary: item.summary,
      url: item.url,
      publishedAt: item.publishedAt,
      label: null,
    });
  }
  console.log(`${symbol}: ${news.length} haberden ${picked.length} tanesi seçildi`);
  return picked;
});

writeFileSync(FILE, `${JSON.stringify(datasetSchema.parse(items), null, 2)}\n`);
console.log(`${items.length} haber yazıldı: ${FILE}`);
