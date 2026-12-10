import type { Status } from "./glyphs";

export interface DeriveStatusInput {
  /** When the last report arrived (ms since epoch or a Date), or null if none has. */
  lastReportAt: number | Date | null;
  /** The source's report interval in ms. */
  intervalMs: number;
  /** Now, in ms since epoch. Default Date.now(). */
  now?: number;
  /** The user paused the stream. */
  paused?: boolean;
  /** The source reported a failure. */
  down?: boolean;
  /** Showing a stored copy on purpose. */
  cached?: boolean;
  /** Intervals without a report before the data is stale. Default 2 (DESIGN.md 3.6). */
  staleAfter?: number;
}

/**
 * The status a live source should show (DESIGN.md 3.6): Down beats Paused beats Cached; with
 * no report for more than `staleAfter` intervals (or none yet) it is Stale; otherwise Live.
 * Pure and server-safe.
 */
export function deriveStatus({ lastReportAt, intervalMs, now = Date.now(), paused = false, down = false, cached = false, staleAfter = 2 }: DeriveStatusInput): Status {
  if (down) return "down";
  if (paused) return "paused";
  if (cached) return "cached";
  if (lastReportAt === null) return "stale";
  const last = typeof lastReportAt === "number" ? lastReportAt : lastReportAt.getTime();
  return now - last > staleAfter * intervalMs ? "stale" : "live";
}
