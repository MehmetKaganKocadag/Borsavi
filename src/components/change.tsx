import { formatPercent } from "@/lib/format";

export function Change({ percent }: { percent: number }) {
  const color =
    percent > 0 ? "text-gain" : percent < 0 ? "text-loss" : "text-muted";
  return (
    <span className={`font-medium tabular-nums ${color}`}>
      {formatPercent(percent)}
    </span>
  );
}
