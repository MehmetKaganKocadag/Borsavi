import type { Result } from "@/lib/result";
import type { NewsAnalysis } from "@/prompts/news-analysis/schema";

const IMPACT: Record<NewsAnalysis["impact"], { label: string; color: string }> = {
  positive: { label: "Olumlu", color: "text-gain" },
  negative: { label: "Olumsuz", color: "text-loss" },
  neutral: { label: "Nötr", color: "text-foreground" },
};

export async function NewsInsight({
  analysis,
  index,
}: {
  analysis: Promise<Result<NewsAnalysis[]>>;
  index: number;
}) {
  const result = await analysis;
  if (!result.ok) return null;
  const { relevance, impact, summary, reason } = result.data[index];

  if (relevance === "none") {
    return <p className="mt-2 text-sm text-muted">Şirketle ilgisi yok. {summary}</p>;
  }
  return (
    <div className="mt-2 text-sm">
      <p>{summary}</p>
      <p className="mt-1 text-muted">
        <span className={`font-medium ${IMPACT[impact].color}`}>
          {IMPACT[impact].label}
          {relevance === "indirect" && ", dolaylı"}:
        </span>{" "}
        {reason}
      </p>
    </div>
  );
}
