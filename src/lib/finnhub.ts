import { fetchJson } from "./http";
import { SourceError } from "./result";

export type Quote = {
  price: number;
  change: number;
  changePercent: number;
  previousClose: number;
  dayHigh: number;
  dayLow: number;
  /** ISO 8601 */
  time: string;
};

export type Profile = {
  name: string;
  exchange: string;
  industry: string;
  /** Milyon, `currency` cinsinden */
  marketCap: number | null;
  currency: string;
};

export type Metrics = {
  peRatio: number | null;
  netMargin: number | null;
  yearHigh: number | null;
  yearLow: number | null;
  /** YYYY-MM-DD */
  yearHighDate: string | null;
  yearLowDate: string | null;
  /** Yüzde değişim */
  returns: {
    days5: number | null;
    monthToDate: number | null;
    weeks13: number | null;
    weeks26: number | null;
    yearToDate: number | null;
    weeks52: number | null;
  };
};

export type NewsItem = {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  /** ISO 8601 */
  publishedAt: string;
};

function request<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) throw new SourceError("missing_key", "FINNHUB_API_KEY tanımlı değil");
  const url = new URL(`https://finnhub.io/api/v1${path}`);
  url.search = new URLSearchParams(params).toString();
  // Anahtar URL'de değil başlıkta: loglara düşmez.
  return fetchJson<T>("Finnhub", url, { "X-Finnhub-Token": key });
}

const numberOrNull = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const stringOrNull = (value: unknown) => (typeof value === "string" ? value : null);

export async function fetchQuote(symbol: string): Promise<Quote> {
  const q = await request<{
    c: number;
    d: number | null;
    dp: number | null;
    pc: number;
    h: number;
    l: number;
    t: number;
  }>("/quote", { symbol });
  // Finnhub bilinmeyen sembolde hata yerine sıfır döndürüyor.
  if (!q.c || !q.t) throw new SourceError("not_found", `${symbol} bulunamadı`);
  return {
    price: q.c,
    change: q.d ?? 0,
    changePercent: q.dp ?? 0,
    previousClose: q.pc,
    dayHigh: q.h,
    dayLow: q.l,
    time: new Date(q.t * 1000).toISOString(),
  };
}

export async function fetchProfile(symbol: string): Promise<Profile> {
  const p = await request<{
    name?: string;
    exchange?: string;
    finnhubIndustry?: string;
    marketCapitalization?: number;
    currency?: string;
  }>("/stock/profile2", { symbol });
  if (!p.name) throw new SourceError("not_found", `${symbol} profili yok`);
  return {
    name: p.name,
    exchange: p.exchange ?? "",
    industry: p.finnhubIndustry ?? "",
    marketCap: numberOrNull(p.marketCapitalization),
    currency: p.currency ?? "USD",
  };
}

export async function fetchMetrics(symbol: string): Promise<Metrics> {
  const { metric } = await request<{ metric?: Record<string, unknown> }>(
    "/stock/metric",
    { symbol, metric: "all" },
  );
  return {
    peRatio: numberOrNull(metric?.peTTM),
    netMargin: numberOrNull(metric?.netProfitMarginTTM),
    yearHigh: numberOrNull(metric?.["52WeekHigh"]),
    yearLow: numberOrNull(metric?.["52WeekLow"]),
    yearHighDate: stringOrNull(metric?.["52WeekHighDate"]),
    yearLowDate: stringOrNull(metric?.["52WeekLowDate"]),
    returns: {
      days5: numberOrNull(metric?.["5DayPriceReturnDaily"]),
      monthToDate: numberOrNull(metric?.monthToDatePriceReturnDaily),
      weeks13: numberOrNull(metric?.["13WeekPriceReturnDaily"]),
      weeks26: numberOrNull(metric?.["26WeekPriceReturnDaily"]),
      yearToDate: numberOrNull(metric?.yearToDatePriceReturnDaily),
      weeks52: numberOrNull(metric?.["52WeekPriceReturnDaily"]),
    },
  };
}

export async function fetchNews(
  symbol: string,
  days = 7,
  limit = 12,
): Promise<NewsItem[]> {
  const day = (offset: number) =>
    new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
  const items = await request<
    {
      id: number;
      headline: string;
      summary: string;
      source: string;
      url: string;
      datetime: number;
    }[]
  >("/company-news", { symbol, from: day(days), to: day(0) });

  return items
    .filter((n) => n.headline && n.url.startsWith("https://"))
    .sort((a, b) => b.datetime - a.datetime)
    .slice(0, limit)
    .map((n) => ({
      id: n.id,
      headline: n.headline,
      summary: n.summary,
      source: n.source,
      url: n.url,
      publishedAt: new Date(n.datetime * 1000).toISOString(),
    }));
}
