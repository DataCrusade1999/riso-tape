import type { ChartPoint } from "./live-chart";

/**
 * A chart's status from its points (plan 3.15): paused when the caller paused it; stale when
 * the newest `staleAfterGaps` reports (default 3) are all gaps; live otherwise. Pure.
 */
export function deriveChartStatus(points: readonly ChartPoint[], { paused = false, staleAfterGaps = 3 }: { paused?: boolean; staleAfterGaps?: number } = {}): "live" | "stale" | "paused" {
  if (paused) return "paused";
  const tail = points.slice(-staleAfterGaps);
  if (tail.length === staleAfterGaps && tail.every((p) => p.value === null)) return "stale";
  return "live";
}
