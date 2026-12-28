import {
  activeVersion,
  buildSystem,
  toolsFor,
  type Version,
} from "@/prompts/stock-chat";
import { isToolName, type ToolName } from "@/prompts/stock-chat/tools";
import type { Metrics, NewsItem, Profile, Quote } from "./finnhub";
import { generateWithTools, type ChatMessage } from "./gemini";
import type { Result } from "./result";
import type { Filing } from "./sec";
import { parseSymbol } from "./symbol";

/** Uygulamada canlı kaynaklar, testlerde sabit veriler verilir. */
export type StockData = {
  getQuote: (symbol: string) => Promise<Result<Quote>>;
  getProfile: (symbol: string) => Promise<Result<Profile>>;
  getMetrics: (symbol: string) => Promise<Result<Metrics>>;
  getNews: (symbol: string) => Promise<Result<NewsItem[]>>;
  getFilings: (symbol: string) => Promise<Result<Filing[]>>;
};

export type ToolUse = { tool: ToolName; symbol: string; ok: boolean };
export type ChatAnswer = { answer: string; toolUses: ToolUse[] };

function mapResult<T, U>(result: Result<T>, map: (data: T) => U): Result<U> {
  return result.ok ? { ok: true, data: map(result.data) } : result;
}

/** Yuvarlama modele bırakılmaz: 38,0052'yi "38,00" diye yazabiliyor. */
const round = (value: number | null) =>
  value === null ? null : Math.round(value * 100) / 100;

/** Alan adları birimi de söyler; model "5016422" değerinin milyon olduğunu bilemez. */
const readers: Record<
  ToolName,
  (data: StockData, symbol: string) => Promise<Result<unknown>>
> = {
  get_quote: async (data, symbol) =>
    mapResult(await data.getQuote(symbol), (q) => ({
      price_usd: round(q.price),
      change_usd: round(q.change),
      change_percent: round(q.changePercent),
      previous_close_usd: round(q.previousClose),
      day_high_usd: round(q.dayHigh),
      day_low_usd: round(q.dayLow),
      time_utc: q.time,
    })),
  get_company_profile: async (data, symbol) =>
    mapResult(await data.getProfile(symbol), (p) => ({
      name: p.name,
      industry: p.industry,
      exchange: p.exchange,
      market_cap_billion:
        p.marketCap === null ? null : Math.round(p.marketCap / 100) / 10,
      market_cap_currency: p.currency,
    })),
  get_financial_ratios: async (data, symbol) =>
    mapResult(await data.getMetrics(symbol), (m) => ({
      price_to_earnings: round(m.peRatio),
      net_margin_percent: round(m.netMargin),
      week_52_high_usd: round(m.yearHigh),
      week_52_low_usd: round(m.yearLow),
    })),
  get_price_performance: async (data, symbol) =>
    mapResult(await data.getMetrics(symbol), (m) => ({
      change_5_days_percent: round(m.returns.days5),
      change_month_to_date_percent: round(m.returns.monthToDate),
      change_13_weeks_percent: round(m.returns.weeks13),
      change_26_weeks_percent: round(m.returns.weeks26),
      change_year_to_date_percent: round(m.returns.yearToDate),
      change_52_weeks_percent: round(m.returns.weeks52),
      week_52_high_usd: round(m.yearHigh),
      week_52_high_date: m.yearHighDate,
      week_52_low_usd: round(m.yearLow),
      week_52_low_date: m.yearLowDate,
    })),
  get_news: async (data, symbol) =>
    mapResult(await data.getNews(symbol), (news) =>
      news.map(({ headline, summary, source, publishedAt }) => ({
        headline,
        summary,
        source,
        published_utc: publishedAt,
      })),
    ),
  get_sec_filings: async (data, symbol) =>
    mapResult(await data.getFilings(symbol), (filings) =>
      filings.map(({ form, filedAt }) => ({ form, filed_at: filedAt })),
    ),
};

export const readTool = (data: StockData, tool: ToolName, symbol: string) =>
  readers[tool](data, symbol);

export async function answerQuestion(options: {
  symbol: string;
  messages: ChatMessage[];
  data: StockData;
  version?: Version;
  beforeRequest?: () => Promise<void>;
}): Promise<ChatAnswer> {
  const version = options.version ?? activeVersion;
  const toolUses: ToolUse[] = [];

  const answer = await generateWithTools({
    system: buildSystem(version, options.symbol, new Date()),
    messages: options.messages,
    tools: toolsFor(version),
    beforeRequest: options.beforeRequest,
    execute: async (name, args) => {
      const symbol = parseSymbol(String(args.symbol ?? ""));
      if (!isToolName(name) || !symbol) return { ok: false, reason: "not_found" };
      const result = await readTool(options.data, name, symbol);
      toolUses.push({ tool: name, symbol, ok: result.ok });
      return result;
    },
  });
  return { answer, toolUses };
}
