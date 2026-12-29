import { z } from "zod";

/** Structured Output: modelin uymak zorunda olduğu yanıt biçimi. */
export const newsAnalysisSchema = z.object({
  items: z.array(
    z.object({
      no: z.number().int().describe("Haberin girdideki numarası"),
      relevance: z
        .enum(["direct", "indirect", "none"])
        .describe("Haberin şirketle ilgisi"),
      reason: z.string().describe("Etki kararının gerekçesi, tek Türkçe cümle"),
      impact: z
        .enum(["positive", "negative", "neutral"])
        .describe("Haberin şirket için etkisi"),
      summary: z.string().describe("Haberin özeti, tek Türkçe cümle"),
    }),
  ),
});

export type NewsAnalysis = z.infer<typeof newsAnalysisSchema>["items"][number];
