import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeLayout } from "../lib/theme-layout";
import { attributes, DARK_KEY, GROUND, hrefIn, type SiteTheme, THEME_KEY, THEMES, WEAR_FIRST } from "../lib/themes";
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

it("leads to the same place in the reader's look (#426)", () => {
  const to = (theme: SiteTheme, dark: boolean) => ["/", "/showcase/", "/storybook/", "/docs/"].map((href) => hrefIn({ theme, dark }, href));
  expect(to("overprint", false)).toEqual(["/", "/showcase/", "/storybook/", "/docs/"]);
  expect(to("overprint", true)).toEqual(["/", "/showcase/", "/storybook/?globals=theme:dark", "/docs/"]);
  expect(to("bands", false)).toEqual(["/bands/", "/showcase/bands/", "/storybook/?globals=theme:bands", "/docs/"]);
  expect(to("gazette", true)).toEqual(["/gazette/", "/showcase/gazette/", "/storybook/?globals=theme:gazette-dark", "/docs/"]);
});

// The script that runs before the first paint says the same as the function the controls use.
describe("the look the reader chose, before the first paint", () => {
  const page = (theme: SiteTheme, path: string, stored: Record<string, string>) => {
    const root = { dataset: { ...attributes({ theme, dark: false }) } as Record<string, string> };
    const body = { dataset: (GROUND[theme] ? { rtGround: GROUND[theme] } : {}) as Record<string, string> };
    runInNewContext(WEAR_FIRST, { document: { documentElement: root, body }, location: { pathname: path }, localStorage: { getItem: (key: string) => stored[key] ?? null, setItem: (key: string, value: string) => void (stored[key] = value) } });
    return { ...root.dataset, ...body.dataset };
  };
  const want = (theme: SiteTheme, dark: boolean) => ({ ...attributes({ theme, dark }), ...(GROUND[theme] ? { rtGround: GROUND[theme] } : {}) });

  it.each(["overprint", "bands", "gazette"] as const)("%s: from storage on the docs and the editor, from the address on a theme's page", (theme) => {
    for (const dark of [false, true]) {
      const stored = { [THEME_KEY]: theme, [DARK_KEY]: dark ? "1" : "0" };
      expect(page("overprint", "/docs/button/", stored)).toEqual(want(theme, dark));
      expect(page("overprint", "/play/", stored)).toEqual(want(theme, dark));
      expect(page("overprint", "/", { ...stored })).toEqual(want("overprint", dark));
      expect(page("bands", "/bands/", { ...stored })).toEqual(want("bands", dark));
    }
  });

  it("a theme's own page is remembered for the pages without one (#426)", () => {
    const stored: Record<string, string> = { [DARK_KEY]: "1" };
    for (const { theme, href } of THEMES) {
      page(theme, href, stored);
      expect(page("overprint", "/play/", stored)).toEqual(want(theme, true));
    }
  });

  it("is light Overprint with nothing stored, or with something it doesn't know", () => {
    expect(page("overprint", "/docs/", {})).toEqual({});
    expect(page("overprint", "/docs/", { [THEME_KEY]: "neon", [DARK_KEY]: "yes" })).toEqual({});
  });
});
