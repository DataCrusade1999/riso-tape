import { describe, expect, it } from "vitest";
import { type Feed, firstFeed, nextFeed } from "./made-up-data";

const run = (steps: number): Feed => {
  let feed = firstFeed;
  for (let i = 0; i < steps; i++) feed = nextFeed(feed);
  return feed;
};

describe("the made-up feed", () => {
  it("adds one log entry a step, newest first, each with its own id", () => {
    const feed = run(30);
    expect(feed.entries[0]!.at).toBeGreaterThan(feed.entries[1]!.at as number);
    expect(new Set(feed.entries.map((e) => e.id)).size).toBe(feed.entries.length);
  });

  it("adds a chart report every fifth step and counts it in the totals", () => {
    expect(run(4).points).toEqual(firstFeed.points);
    const feed = run(5);
    const report = feed.points.at(-1)!;
    expect(report.at).toBe((firstFeed.points.at(-1)!.at as number) + 10_000);
    expect(feed.queries).toBe(firstFeed.queries + report.value!);
    expect(feed.lastMinute).toBe(feed.points.slice(-6).reduce((sum, p) => sum + (p.value ?? 0), 0));
  });

  it("does not grow without end", () => {
    const feed = run(2000);
    expect(feed.points.length).toBeLessThanOrEqual(40);
    expect(feed.entries.length).toBeLessThanOrEqual(40);
  });

  it("keeps every report inside the chart's scale", () => {
    for (const p of run(1000).points) expect(p.value).toBeLessThanOrEqual(80);
  });

  it("uses only example domains", () => {
    for (const e of run(200).entries) expect(e.subject).toMatch(/\.example\.(com|net|org)$/);
  });
});
