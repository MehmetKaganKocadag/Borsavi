import {
  activeVersion,
  buildInput,
  versions,
  type NewsInput,
  type Version,
} from "@/prompts/news-analysis";
import { newsAnalysisSchema, type NewsAnalysis } from "@/prompts/news-analysis/schema";
import { generateStructured } from "./gemini";
import { SourceError } from "./result";

/** Tüm haberleri tek istekte analiz eder; sonuç, girdiyle aynı sıradadır. */
export async function analyzeNews(
  company: string,
  news: NewsInput[],
  version: Version = activeVersion,
): Promise<NewsAnalysis[]> {
  const { items } = await generateStructured({
    system: versions[version],
    input: buildInput(company, news),
    schema: newsAnalysisSchema,
  });
  // Şema biçimi garanti eder, eksik ya da fazladan haber olmadığını etmez.
  const byNo = new Map(items.map((item) => [item.no, item]));
  return news.map((_, i) => {
    const item = byNo.get(i + 1);
    if (!item) throw new SourceError("unavailable", `Gemini ${i + 1}. haberi atladı`);
    return item;
  });
}
