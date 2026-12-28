import type { NewsItem } from "@/lib/finnhub";
import * as v1 from "./v1";
import * as v2 from "./v2";
import * as v3 from "./v3";

export const versions = { v1: v1.system, v2: v2.system, v3: v3.system };
export type Version = keyof typeof versions;

/** Uygulamanın kullandığı sürüm. Eski sürümler karşılaştırma için silinmez. */
export const activeVersion: Version = "v3";

export type NewsInput = Pick<NewsItem, "headline" | "summary">;

export function buildInput(company: string, news: NewsInput[]): string {
  return JSON.stringify(
    {
      company,
      news: news.map(({ headline, summary }, i) => ({ no: i + 1, headline, summary })),
    },
    null,
    1,
  );
}
