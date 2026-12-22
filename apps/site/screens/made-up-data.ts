// The dashboard's data, all of it invented. A step is two seconds: each one brings a log entry,
// every fifth a chart report. Nothing here reads the clock or rolls a die, so the server and the
// browser draw the same first screen.
import { useEffect, useState } from "react";
import type { ChartPoint, LogEntry, LogResult, Status } from "@datacrusade1999/riso-tape/react";

const STEP_MS = 2000;
const STEPS_PER_REPORT = 5;
const KEEP = 40;
const START = Date.UTC(2026, 0, 1, 12, 9, 40);

export const services: { name: string; status: Status; label?: string }[] = [
  { name: "Web", status: "live" },
  { name: "API", status: "live" },
  { name: "Backup", status: "down" },
  { name: "Queue", status: "paused" },
  { name: "Search", status: "stale", label: "Stale, 4 min" },
  { name: "Docs", status: "cached" },
];

const REQUESTS: [source: string, domain: string, result: LogResult][] = [
  ["Laptop", "api.example.com", "allowed"],
  ["Phone", "ads.example.net", "blocked"],
  ["TV", "cdn.example.org", "cached"],
  ["Laptop", "mail.example.com", "allowed"],
  ["Kettle", "telemetry.example.net", "blocked"],
  ["Phone", "news.example.org", "allowed"],
  ["Tablet", "cdn.example.org", "cached"],
  ["Laptop", "docs.example.com", "allowed"],
];

const entry = (step: number): LogEntry => {
  const [source, domain, result] = REQUESTS[(step * 3 + REQUESTS.length * KEEP) % REQUESTS.length]!;
  return { id: `query-${step}`, at: START + step * STEP_MS, source, domain, result };
};

const report = (n: number): ChartPoint & { value: number } => ({
  at: START + n * STEPS_PER_REPORT * STEP_MS,
  value: Math.round(48 + 18 * Math.sin(n / 3) + 10 * Math.sin(n * 1.7)),
  share: 0.14 + 0.06 * Math.cos(n / 2),
});

export interface Feed {
  step: number;
  /** Newest first. */
  entries: LogEntry[];
  /** Newest last. */
  points: ChartPoint[];
  queries: number;
  blocked: number;
  cached: number;
  lastMinute: number;
}

const sumLastMinute = (points: ChartPoint[]) => points.slice(-6).reduce((sum, p) => sum + (p.value ?? 0), 0);

// One report is missing, so the chart shows how it draws a gap.
const firstPoints: ChartPoint[] = Array.from({ length: KEEP }, (_, i) => {
  const point = report(i - KEEP + 1);
  return i === 26 ? { at: point.at, value: null } : point;
});

export const firstFeed: Feed = {
  step: 0,
  entries: Array.from({ length: KEEP }, (_, i) => entry(-i)),
  points: firstPoints,
  queries: 48_210,
  blocked: 6_749,
  cached: 29_408,
  lastMinute: sumLastMinute(firstPoints),
};

export function nextFeed(feed: Feed): Feed {
  const step = feed.step + 1;
  const next = { ...feed, step, entries: [entry(step), ...feed.entries].slice(0, KEEP) };
  if (step % STEPS_PER_REPORT !== 0) return next;
  const point = report(step / STEPS_PER_REPORT);
  const points = [...feed.points, point].slice(-KEEP);
  return {
    ...next,
    points,
    queries: feed.queries + point.value,
    blocked: feed.blocked + Math.round(point.value * point.share!),
    cached: feed.cached + Math.round(point.value * 0.61),
    lastMinute: sumLastMinute(points),
  };
}

export function useMadeUpFeed(running: boolean): Feed {
  const [feed, setFeed] = useState(firstFeed);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setFeed(nextFeed), STEP_MS);
    return () => clearInterval(id);
  }, [running]);
  return feed;
}
