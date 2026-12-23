import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { ThemeLayout } from "../lib/theme-layout";
import { counted } from "../lib/visits";

// The real one renders nothing on the server.
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => <i>counted</i> }));
afterEach(() => vi.unstubAllEnvs());

it.each([
  ["overprint", "<body>"],
  ["bands", '<body data-rt-ground="aurora">'],
  ["gazette", '<body data-rt-ground="gazette">'],
] as const)("puts %s on its own page ground", (theme, body) => {
  expect(renderToStaticMarkup(<ThemeLayout theme={theme}>x</ThemeLayout>)).toContain(body);
});

// Anywhere else the script it loads is a 404.
it("counts visits on Vercel only", () => {
  const page = () => renderToStaticMarkup(<ThemeLayout theme="overprint">x</ThemeLayout>);
  vi.stubEnv("VERCEL", "1");
  expect(page()).toContain("counted");
  vi.stubEnv("VERCEL", undefined);
  expect(page()).not.toContain("counted");
});

// A code link holds the reader's code after the "#".
it("counts an address without the code it holds", () => {
  expect(counted({ type: "pageview", url: "https://example.com/play/#theme=bands&code=abc" })).toEqual({ type: "pageview", url: "https://example.com/play/" });
});
