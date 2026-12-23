import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const config = JSON.parse(readFileSync(new URL("../../../vercel.json", import.meta.url), "utf8"));
const redirects = config.redirects ?? [];

// Vercel path-to-regexp sources; these tests only need literal, :path* and :path+ forms.
const matches = (source, path) => new RegExp(`^${source.replace(/:path[*+]/g, ".*")}$`).test(path);
const hits = (path) => redirects.filter((r) => matches(r.source, path));

const headers = (path) =>
  Object.fromEntries((config.headers ?? []).filter((h) => new RegExp(`^${h.source}$`).test(path)).flatMap((h) => h.headers.map(({ key, value }) => [key, value])));

// Every preview counts towards the plan's 100 deployments a day, so only main deploys by itself (#406).
it("deploys main and no other branch", () => {
  expect(config.git.deploymentEnabled).toEqual({ "**": false, main: true });
});

describe("vercel.json headers", () => {
  // Only files with a hash in their name: anything else would stay stale for a year.
  it.each(["/_next/static/chunks/a1.js", "/storybook/assets/a-1.js", "/showcase/assets/a-1.js"])("caches %s for good", (path) => {
    expect(headers(path)["Cache-Control"]).toContain("immutable");
  });

  it.each(["/", "/docs/button/", "/tokens.css", "/storybook/sb-manager/runtime.js"])("lets %s change", (path) => {
    expect(headers(path)["Cache-Control"]).toBeUndefined();
  });

  it("lets Storybook frame its own stories, and keeps the bare frame out of search", () => {
    expect(headers("/storybook/iframe.html")).toMatchObject({ "X-Frame-Options": "SAMEORIGIN", "X-Robots-Tag": "noindex" });
    expect(headers("/storybook/")["X-Robots-Tag"]).toBeUndefined();
  });
});

describe("vercel.json redirects", () => {
  it("sends / with a path query to /storybook/, keeping the query", () => {
    const rule = redirects.find((r) => r.source === "/" && r.has?.some((h) => h.type === "query" && h.key === "path"));
    expect(rule).toBeDefined();
    expect(rule.destination).toBe("/storybook/");
  });

  it.each([
    ["/iframe.html", "/storybook/iframe.html"],
    ["/index.json", "/storybook/index.json"],
    ["/index.html", "/"],
    ["/:path+/index.html", "/:path+/"],
    ["/showcase", "/showcase/"], // their files are named from their own folder
    ["/storybook", "/storybook/"],
    ["/showcase/bands", "/showcase/bands/"],
    ["/showcase/gazette", "/showcase/gazette/"],
    ["/showcase/gazette.html", "/showcase/gazette/"],
    ["/type/", "/docs/type/"],
    ["/type", "/docs/type/"],
    ["/grounds/", "/docs/themes/#every-background"],
    ["/grounds", "/docs/themes/#every-background"],
    ["/playground", "/showcase/"],
    ["/playground/", "/showcase/"],
    ["/playground/:path*", "/showcase/:path*"],
  ])("sends %s to %s", (source, destination) => {
    const rule = redirects.find((r) => r.source === source);
    expect(rule?.destination).toBe(destination);
  });

  it("never redirects / without the path query", () => {
    expect(redirects.filter((r) => r.source === "/").every((r) => r.has?.length)).toBe(true);
  });

  it.each(["/showcase/", "/showcase/bands/", "/showcase/gazette/", "/storybook/", "/sandbox/", "/bands/", "/gazette/"])("leaves %s alone", (path) => {
    expect(hits(path)).toEqual([]);
  });
});
