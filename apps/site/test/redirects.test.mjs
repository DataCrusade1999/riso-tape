import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const config = JSON.parse(readFileSync(new URL("../../../vercel.json", import.meta.url), "utf8"));
const redirects = config.redirects ?? [];

// Vercel path-to-regexp sources; these tests only need literal and :path* forms.
const matches = (source, path) => new RegExp(`^${source.replace(/:path\*/g, ".*")}$`).test(path);
const hits = (path) => redirects.filter((r) => matches(r.source, path));

describe("vercel.json redirects", () => {
  it("sends / with a path query to /storybook/, keeping the query", () => {
    const rule = redirects.find((r) => r.source === "/" && r.has?.some((h) => h.type === "query" && h.key === "path"));
    expect(rule).toBeDefined();
    expect(rule.destination).toBe("/storybook/");
  });

  it.each([
    ["/iframe.html", "/storybook/iframe.html"],
    ["/index.json", "/storybook/index.json"],
  ])("sends %s to %s", (source, destination) => {
    const rule = redirects.find((r) => r.source === source);
    expect(rule?.destination).toBe(destination);
  });

  it("never redirects / without the path query", () => {
    expect(redirects.filter((r) => r.source === "/").every((r) => r.has?.length)).toBe(true);
  });

  it.each(["/type/", "/grounds/", "/playground/", "/bands/", "/gazette/"])("leaves %s alone", (path) => {
    expect(hits(path)).toEqual([]);
  });
});
