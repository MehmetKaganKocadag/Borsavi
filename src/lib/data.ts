import "server-only";
import { cacheLife } from "next/cache";
import type { NewsInput } from "@/prompts/news-analysis";
import { analyzeNews } from "./analyze-news";
import * as finnhub from "./finnhub";
import { toResult, type Result } from "./result";
import * as sec from "./sec";

const MINUTE = 60;

/** Başarılı yanıt `minutes` kadar saklanır; hata kısa tutulur ki düzelince görünsün. */
function setLife(result: Result<unknown>, minutes: number) {
  const revalidate = result.ok ? minutes * MINUTE : 10;
  cacheLife({ stale: 30, revalidate, expire: revalidate * 5 });
}

export async function getQuote(symbol: string) {
  "use cache";
  const result = await toResult(() => finnhub.fetchQuote(symbol));
  setLife(result, 1);
  return result;
}

export async function getProfile(symbol: string) {
  "use cache";
  const result = await toResult(() => finnhub.fetchProfile(symbol));
  setLife(result, 24 * 60);
  return result;
}

export async function getMetrics(symbol: string) {
  "use cache";
  const result = await toResult(() => finnhub.fetchMetrics(symbol));
  setLife(result, 60);
  return result;
}

export async function getNews(symbol: string) {
  "use cache";
  const result = await toResult(() => finnhub.fetchNews(symbol));
  setLife(result, 10);
  return result;
}

/** Anahtar haberlerin içeriği olduğu için aynı haberler Gemini'ye tekrar sorulmaz. */
export async function getNewsAnalysis(company: string, news: NewsInput[]) {
  "use cache";
  const result = await toResult(() => analyzeNews(company, news));
  setLife(result, 6 * 60);
  return result;
}

export async function getFilings(symbol: string) {
  "use cache";
  const result = await toResult(() => sec.fetchFilings(symbol));
  setLife(result, 30);
  return result;
}
