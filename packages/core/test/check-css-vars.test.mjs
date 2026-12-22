import { describe, expect, test } from "vitest";
import { allowedQueryWidths, checkCssVars, greenTokens } from "../scripts/check-css-vars.mjs";

const tokenCss = `:root {
  --rt-ink-navy: #1d2340;
  --rt-ink-pink: #ff48b0;
  --rt-ink-pink-tint: #ff8fcc;
  --rt-color-state-live: var(--rt-ink-pink);
  --rt-ground-pink-text: var(--rt-ink-navy);
  --rt-breakpoint-sm: 600px;
  --rt-breakpoint-md: 900px;
  --rt-layout-track-min-card: 340px;
  --rt-component-table-stack-breakpoint: 600px;
}`;
const groundsCss = `:root { --rt-ground-blend: multiply; }`;
const run = (files) => checkCssVars({ files, tokenCss, groundsCss });

describe("greenTokens with alpha hex (#155)", () => {
  test("8- and 4-digit greens are caught; alpha is ignored", () => {
    const css = ":root { --rt-ink-a: #00ff0080; --rt-ink-b: #0f08; --rt-ink-c: #ff48b0cc; }";
    const found = greenTokens(css);
    expect(found).toHaveLength(2);
    expect(found[0]).toMatch(/--rt-ink-a/);
    expect(found[1]).toMatch(/--rt-ink-b/);
  });
});

describe("checkCssVars", () => {
  test("passes tokens, grounds variables, the consumer input and declared privates", () => {
    expect(
      run({
        "styles/base.css": ":root { --_gap: 16px; }",
        "button/button.css": `.rt-button { --_lift: 2px; color: var(--rt-ink-navy); gap: var(--_gap); translate: var(--_lift);
          mix-blend-mode: var(--rt-ground-blend, multiply); font-family: var(--rt-display-font); }
          @media (min-width: 600px) and (max-width: 899px) {} @media (max-width: 899px) {} @container (min-width: 680px) {}`,
      }),
    ).toEqual([]);
  });

  test("fails an unknown token and an undeclared private", () => {
    const errors = run({ "a/a.css": ".a { color: var(--rt-ink-nope); gap: var(--_missing); }" });
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/--rt-ink-nope/);
    expect(errors[1]).toMatch(/--_missing/);
  });

  test("a private declared in another component file does not count", () => {
    expect(run({ "a/a.css": ".a { --_x: 1px; }", "b/b.css": ".b { width: var(--_x); }" })).toHaveLength(1);
  });

  test("fails var() inside a query condition", () => {
    const errors = run({ "a/a.css": "@media (min-width: var(--rt-breakpoint-md)) { .a { color: red; } }" });
    expect(errors.some((e) => /var\(\) inside an @media/.test(e))).toBe(true);
  });

  test("fails a query width that is not a breakpoint or track width", () => {
    expect(run({ "a/a.css": "@media (min-width: 750px) {}" })).toHaveLength(1);
    expect(run({ "a/a.css": "@container (min-width: 899px) {}" })).toHaveLength(1);
  });

  test("ignores comments", () => {
    expect(run({ "a/a.css": "/* var(--rt-ink-nope) @media (min-width: 1px) { */ .a {}" })).toEqual([]);
  });

  test("allowed widths: breakpoints, stack breakpoints, tracks, twice a track, minus 1px for max-width", () => {
    const { min, max } = allowedQueryWidths(tokenCss);
    expect([...min].sort((a, b) => a - b)).toEqual([340, 600, 680, 900]);
    expect(max.has(899)).toBe(true);
    expect(min.has(899)).toBe(false);
  });
});

describe("pink never carries text", () => {
  const pinkErrors = (files) => run(files).filter((e) => /pink as a text colour/.test(e));

  test("lets a misregistration ghost be pink, and nothing beside or inside it", () => {
    expect(pinkErrors({ "a/a.css": '.a .rt-title__ghost[data-layer="1"] { color: var(--rt-ink-pink); }' })).toEqual([]);
    expect(pinkErrors({ "a/a.css": ".rt-title__ghost, .a { color: var(--rt-ink-pink); }" })).toHaveLength(1);
    expect(pinkErrors({ "a/a.css": ".rt-title__ghost .a { color: var(--rt-ink-pink); }" })).toHaveLength(1);
  });

  test("fails pink as color, text fill or caret, directly or through a token", () => {
    expect(pinkErrors({ "a/a.css": ".a { color: var(--rt-ink-pink); }" })).toHaveLength(1);
    expect(pinkErrors({ "a/a.css": ".a { -webkit-text-fill-color: var(--rt-ink-pink-tint); }" })).toHaveLength(1);
    expect(pinkErrors({ "a/a.css": ".a { caret-color: var(--rt-color-state-live); }" })).toHaveLength(1);
    expect(pinkErrors({ "a/a.css": ".a { COLOR: var(--rt-ink-pink); }" })).toHaveLength(1);
  });

  test("follows privates declared in the file or in styles/", () => {
    expect(pinkErrors({ "a/a.css": ".a { --_fg: var(--rt-ink-pink); color: var(--_fg); }" })).toHaveLength(1);
    expect(
      pinkErrors({ "styles/base.css": ":root { --_accent: var(--rt-color-state-live); }", "a/a.css": ".a { color: var(--_accent); }" }),
    ).toHaveLength(1);
  });

  test("allows pink as a fill, border, shadow or underline, and navy text on a pink ground", () => {
    const css = `.a {
      background-color: var(--rt-ink-pink);
      border-color: var(--rt-ink-pink);
      box-shadow: 4px 4px 0 var(--rt-ink-pink);
      text-decoration-color: var(--rt-ink-pink);
      color: var(--rt-ground-pink-text);
    }`;
    expect(pinkErrors({ "a/a.css": css })).toEqual([]);
  });

  test("ignores pink in comments", () => {
    expect(pinkErrors({ "a/a.css": "/* color: var(--rt-ink-pink); */ .a { color: var(--rt-ink-navy); }" })).toEqual([]);
  });
});

describe("there is no green", () => {
  test("flags a green colour token", () => {
    expect(greenTokens(":root { --rt-ink-ok: #2e9e4f; }")).toHaveLength(1);
    expect(greenTokens(":root { --rt-ink-lime: #8f6; }")).toHaveLength(1);
    expect(greenTokens(":root { --rt-ink-extra: #002800; }")).toHaveLength(1);
  });

  test("passes the riso inks, greys and near-whites", () => {
    expect(greenTokens(tokenCss)).toEqual([]);
    expect(greenTokens(":root { --a: #0078bf; --b: #f56a76; --c: #f1f2ee; --d: #91c1db; --e: #5a6075; }")).toEqual([]);
  });

  test("leaves Bands alone: its primitives and its theme block may be green", () => {
    const green = "#2e9e4f";
    expect(greenTokens(`:root { --rt-band-teal: #03cea4; --rt-band-ok: ${green}; }`)).toEqual([]);
    expect(greenTokens(`[data-theme="bands"] { --rt-color-state-ok: ${green}; }`)).toEqual([]);
    expect(greenTokens(`[data-theme="bands"] { --a: #fff; }\n:root { --rt-ink-ok: ${green}; }`)).toHaveLength(1);
  });

  test("leaves the shared data inks alone: they carry data, never status", () => {
    expect(greenTokens(":root { --rt-data-ink-green: #519d5e; }")).toEqual([]);
  });

  test("leaves Gazette alone: its primitives and its theme block are its own palette", () => {
    const green = "#2e9e4f";
    expect(greenTokens(`:root { --rt-gazette-green: ${green}; }`)).toEqual([]);
    expect(greenTokens(`[data-theme="gazette"] { --rt-color-state-ok: ${green}; }`)).toEqual([]);
    expect(greenTokens(`[data-theme="gazette"] { --a: #fff; }\n:root { --rt-ink-ok: ${green}; }`)).toHaveLength(1);
  });

  test("fails checkCssVars when tokens.css has a green token", () => {
    const errors = checkCssVars({ files: {}, tokenCss: `${tokenCss}\n:root { --rt-ink-ok: #2e9e4f; }`, groundsCss });
    expect(errors.some((e) => /is green/.test(e))).toBe(true);
  });
});
