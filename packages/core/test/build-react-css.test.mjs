// The component stylesheet build (scripts/build-react-css.mjs): what it strips, what it keeps, and
// how a theme's prefix is made to mean the nearest theme.
import { describe, expect, test } from "vitest";
import { compactCss, nearestTheme } from "../scripts/build-react-css.mjs";

describe("compactCss", () => {
  test("strips comments, whitespace and the last semicolon", () => {
    const src = "/* Button. */\r\n@layer x {\r\n  .a,\r\n  .c > .d {\r\n    color: red; /* why */\r\n  }\r\n\r\n  .b {\r\n\tmargin: 0;\r\n    padding: 0;\r\n  }\r\n}\r\n";
    expect(compactCss(src)).toBe("@layer x{.a,.c > .d{color:red}.b{margin:0;padding:0}}");
  });

  test("leaves values untouched: strings, commas in shadows, !important and empty custom properties", () => {
    const src = '.a {\n  box-shadow: 4px 4px 0 0 var(--x), 8px 8px 0 0 var(--y);\n  content: "  { two; spaces }  ";\n  --e: ;\n  margin: 0 !important;\n}\n';
    expect(compactCss(src)).toBe('.a{box-shadow:4px 4px 0 0 var(--x), 8px 8px 0 0 var(--y);content:"  { two; spaces }  ";--e: ;margin:0 !important}');
  });

  test("ends a statement with its semicolon, so the next file's first rule stands", () => {
    expect(compactCss("/* Order. */\n@layer a, b;\n")).toBe("@layer a, b;");
  });

  test("keeps media queries and their conditions", () => {
    expect(compactCss("@media (max-width: 600px) {\n  .a {\n    margin: 0;\n  }\n}\n")).toBe("@media (max-width: 600px){.a{margin:0}}");
  });
});

describe("nearestTheme", () => {
  test("puts the theme's condition on the part itself, for every selector in a list", () => {
    const out = nearestTheme(':where([data-theme="bands"]) .rt-a:hover .b,\n:where([data-theme="gazette"]) .rt-c');
    expect(out).toMatch(/^:where\(.+\)\.rt-a:hover \.b,\n:where\(.+\)\.rt-c$/s);
    expect(out).not.toContain(':where([data-theme="bands"]) ');
  });

  test("leaves other selectors alone", () => {
    for (const s of [".rt-a", '[data-theme="bands"][data-scheme="dark"]', ":where(.x) .y"]) expect(nearestTheme(s)).toBe(s);
  });
});
