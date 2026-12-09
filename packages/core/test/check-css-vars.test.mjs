import { describe, expect, test } from "vitest";
import { allowedQueryWidths, checkCssVars } from "../scripts/check-css-vars.mjs";

const tokenCss = `:root {
  --rt-ink-navy: #1d2340;
  --rt-breakpoint-sm: 600px;
  --rt-breakpoint-md: 900px;
  --rt-layout-track-min-card: 340px;
  --rt-component-table-stack-breakpoint: 600px;
}`;
const groundsCss = `:root { --rt-ground-blend: multiply; }`;
const run = (files) => checkCssVars({ files, tokenCss, groundsCss });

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
