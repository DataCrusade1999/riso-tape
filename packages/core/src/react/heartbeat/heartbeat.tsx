"use client";
import { type ComponentProps, type JSX, useEffect, useState } from "react";
import { cx } from "../internal/cx";
import { useBeat } from "../internal/use-beat";
import { relativeTime } from "./relative-time";

export type HeartbeatStatus = "live" | "paused" | "down" | "stale";

const WORDS: Record<HeartbeatStatus, string> = { live: "Live", paused: "Paused", down: "Down", stale: "Stale" };

export interface HeartbeatProps extends Omit<ComponentProps<"div">, "children"> {
  status: HeartbeatStatus;
  /** When the last report arrived, or null if none has ("No reports yet"). */
  lastReportAt: number | Date | null;
  /** Changes on every report; each change beats the dot once (at most twice a second). */
  reportKey?: string | number;
  /** The status word. Default "Live", "Paused", "Down" or "Stale". */
  label?: string;
  /** Text when no report has arrived. Default "No reports yet". */
  emptyLabel?: string;
}

/**
 * Heartbeat (DESIGN.md 3.16, plan 3.17): a dot that beats on each report, the status word and
 * "Last report 12s ago" ("12s ago" at 600px and below). Not a live region. Paused is a hollow
 * dot, Down a navy square, Stale a dotted outline. Client component (timers).
 */
export function Heartbeat({ status, lastReportAt, reportKey, label, emptyLabel = "No reports yet", className, ...rest }: HeartbeatProps): JSX.Element {
  const [beat, beatRef] = useBeat(reportKey, status === "live");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [lastReportAt]);
  const at = lastReportAt === null ? null : typeof lastReportAt === "number" ? lastReportAt : lastReportAt.getTime();
  const since = at === null ? null : relativeTime(at, now);
  return (
    <div {...rest} className={cx("rt-heartbeat", className)} data-status={status}>
      <span className="rt-beat-dot rt-heartbeat__dot" data-status={status} data-beat={status === "live" ? beat : undefined} ref={beatRef} aria-hidden="true" />
      <span className="rt-heartbeat__word">{label ?? WORDS[status]}</span>
      {since === null || at === null ? (
        <span className="rt-heartbeat__since">{emptyLabel}</span>
      ) : (
        <time className="rt-heartbeat__since" dateTime={new Date(at).toISOString()} suppressHydrationWarning>
          <span className="rt-heartbeat__long" suppressHydrationWarning>
            {since.long}
          </span>
          <span className="rt-heartbeat__short" suppressHydrationWarning>
            {since.short}
          </span>
        </time>
      )}
    </div>
  );
}
