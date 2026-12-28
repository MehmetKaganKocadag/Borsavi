import { z } from "zod";
import { newsAnalysisSchema } from "@/prompts/news-analysis/schema";

const { relevance, impact } = newsAnalysisSchema.shape.items.element.shape;

export const labelSchema = z
  .object({ relevance, impact })
  .refine((l) => l.relevance !== "none" || l.impact === "neutral", {
    error: "İlgisi olmayan haberin etkisi nötr olmalı",
  });

export const datasetSchema = z.array(
  z.object({
    id: z.string(),
    company: z.string(),
    headline: z.string(),
    summary: z.string(),
    url: z.string(),
    publishedAt: z.string(),
    /** Yalnızca ilk sette var; bağımsız set taslaksız etiketlenir. */
    draft: z.object({ relevance, impact, note: z.string() }).optional(),
    label: labelSchema.nullable(),
  }),
);

export const SETS = {
  bagimsiz: { title: "Bağımsız set", file: "independent.json" },
  ilk: { title: "İlk set", file: "dataset.json" },
} as const;
export type SetName = keyof typeof SETS;
export const isSetName = (name: unknown): name is SetName =>
  typeof name === "string" && Object.hasOwn(SETS, name);

export type Label = z.infer<typeof labelSchema>;
export type LabeledNews = z.infer<typeof datasetSchema>[number];
