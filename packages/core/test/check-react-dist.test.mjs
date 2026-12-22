import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { checkBuiltCss, checkReactDist, textBannedVars } from "../scripts/check-react-dist.mjs";

let dirs = [];
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

// Writes { "src/x.tsx": "...", "dist/x.js": "..." } into a fresh temp dir.
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), "rt-dist-"));
  dirs.push(root);
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  return { srcDir: join(root, "src"), distDir: join(root, "dist") };
}

const good = {
  "src/box.tsx": "export const Box = () => null;",
  "src/toggle.tsx": '"use client";\nimport { useState } from "react";\nexport const Toggle = () => useState(0);',
  "dist/box.js": "const Box = () => null;\nexport { Box };",
  "dist/toggle.js": '"use client";\nimport { useState } from "react";\nexport const Toggle = () => useState(0);',
  "dist/styles.css": "/* a/a.css */\n.a { color: var(--rt-color-text-primary); }\n",
};

describe("checkReactDist", () => {
  test("passes a correct build", () => {
    expect(checkReactDist(tree(good))).toEqual([]);
  });

  test("a client source may start with comments before its directive", () => {
    const src = '// License: MIT\n/* header */\n"use client";\nimport { useState } from "react";\nexport const Toggle = () => useState(0);';
    expect(checkReactDist(tree({ ...good, "src/toggle.tsx": src }))).toEqual([]);
  });

  test("fails a client chunk without its directive", () => {
    const errors = checkReactDist(tree({ ...good, "dist/toggle.js": 'import { useState } from "react";' }));
    expect(errors).toEqual([expect.stringMatching(/toggle\.js: client chunk has 0/)]);
  });

  test("fails a client chunk with two directives", () => {
    const errors = checkReactDist(tree({ ...good, "dist/toggle.js": '"use client";\n"use client";\nexport {};' }));
    expect(errors).toEqual([expect.stringMatching(/toggle\.js: client chunk has 2/)]);
  });

  test("fails a server-safe chunk that starts with the directive", () => {
    const errors = checkReactDist(tree({ ...good, "dist/box.js": '/* c */\n"use client";\nexport {};' }));
    expect(errors).toEqual([expect.stringMatching(/box\.js: server-safe chunk/)]);
  });

  test("fails a server-safe source that uses a hook or imports Radix", () => {
    const errors = checkReactDist(
      tree({ ...good, "src/box.tsx": 'import { useEffect } from "react";\nimport { Dialog } from "radix-ui";\nexport const Box = () => null;' }),
    );
    expect(errors).toEqual([expect.stringMatching(/uses a React hook/), expect.stringMatching(/imports radix-ui or cmdk/)]);
  });

  test("fails a chunk that imports CSS, and a missing or oversized styles.css", () => {
    expect(checkReactDist(tree({ ...good, "dist/box.js": 'import "./box.css";\nexport {};' }))).toEqual([
      expect.stringMatching(/imports CSS/),
    ]);
    const { "dist/styles.css": _, ...noCss } = good;
    expect(checkReactDist(tree(noCss))).toEqual(["dist styles.css is missing"]);
    expect(checkReactDist({ ...tree(good), cssMaxBytes: 10 })).toEqual([expect.stringMatching(/over the 10 byte cap/)]);
    expect(checkReactDist({ ...tree(good), cssMaxGzipBytes: 5 })).toEqual([expect.stringMatching(/gzipped, over the 5 byte gzip cap/)]);
  });
});

describe("checkBuiltCss", () => {
  test("passes hard offset shadows and plain easing", () => {
    expect(checkBuiltCss(".a { box-shadow: 4px 4px 0 var(--x); transition-timing-function: cubic-bezier(0.2, 0, 0, 1); }")).toEqual([]);
  });

  test.each([
    [".a { filter: blur(4px); }", /blur/],
    [".a { box-shadow: 0 2px 8px var(--x); }", /blur radius/],
    [".a { background: linear-gradient(var(--a), var(--b)); }", /gradient/],
    [".a { letter-spacing: 0.1em; }", /letter-spacing/],
    [".a { text-transform: uppercase; }", /uppercase/],
    [".a { text-wrap: balance; }", /browser floor/],
    ["@starting-style { .a { opacity: 0; } }", /browser floor/],
    [".a:focus { outline: none; }", /outline/],
    [".a { transition-timing-function: cubic-bezier(0.3, 1.4, 0.6, 1); }", /overshoots/],
  ])("bans %s", (css, re) => {
    expect(checkBuiltCss(css)).toEqual([expect.stringMatching(re)]);
  });

  test.each([
    [".a { color: #1d2340; }"],
    [".a { border-color: rgb(0 120 191); }"],
    [".a { background: hsl(200 100% 40%); }"],
    [".a { box-shadow: 4px 4px 0 oklch(0.5 0.1 250); }"],
    [".a { color: navy; }"],
    [".a { border: 2px solid Red; }"],
  ])("bans the colour literal in %s", (css) => {
    expect(checkBuiltCss(css)).toEqual([expect.stringMatching(/colour literal/)]);
  });

  test("ignores strings, url() fragments and variable names", () => {
    const css = '.a::before { content: "#123 red"; } .b { filter: url(#fade); } .c { color: var(--rt-ink-navy); transition: color 110ms; }';
    expect(checkBuiltCss(css)).toEqual([]);
  });

  test("allows colour keywords and variables", () => {
    const css = ".a { color: currentColor; background: transparent; border-color: var(--rt-color-border-strong); outline-color: CanvasText; }";
    expect(checkBuiltCss(css)).toEqual([]);
  });

  test("bans pink and red variables as text colour, but not as fills or underlines", () => {
    expect(checkBuiltCss(".a { color: var(--rt-ink-pink); }")).toEqual([expect.stringMatching(/--rt-ink-pink is pink or red/)]);
    expect(checkBuiltCss(".a { COLOR: var(--rt-ink-pink); }")).toEqual([expect.stringMatching(/--rt-ink-pink is pink or red/)]);
    expect(checkBuiltCss(".a { color: var(--rt-color-state-danger); }")).toEqual([expect.stringMatching(/state-danger/)]);
    const ok = ".a { background: var(--rt-color-state-danger); color: var(--rt-color-state-on-danger); text-decoration-color: var(--rt-color-link-underline-hover); }";
    expect(checkBuiltCss(ok)).toEqual([]);
  });

  test("a misregistration ghost may be pink: it is a hidden copy of the words, not the words", () => {
    expect(checkBuiltCss('.a .rt-title__ghost[data-layer="1"]{ color: var(--rt-ink-pink); }')).toEqual([]);
    expect(checkBuiltCss(".rt-title__ghost, .a { color: var(--rt-ink-pink); }")).toHaveLength(1);
    expect(checkBuiltCss(".rt-title__ghost .a { color: var(--rt-ink-pink); }")).toHaveLength(1);
    expect(checkBuiltCss(".rt-alert__ghost { color: var(--rt-ink-pink); }")).toHaveLength(1);
  });

  test("derives the banned text variables from the tokens", () => {
    const banned = textBannedVars();
    for (const name of ["--rt-ink-pink", "--rt-ink-red", "--rt-color-state-danger", "--rt-color-state-down"]) expect(banned.has(name), name).toBe(true);
    for (const name of ["--rt-ink-navy", "--rt-color-text-primary", "--rt-color-state-on-danger"]) expect(banned.has(name), name).toBe(false);
  });

  test("a file that animates needs both reduced-motion forms", () => {
    const only = "/* a/a.css */\n.a { transition: translate 110ms; }\n@media (prefers-reduced-motion: reduce) { .a { transition: none; } }\n";
    expect(checkBuiltCss(only)).toEqual(['a/a.css: animates without a [data-reduce-motion="true"] rule']);
    const both = `${only}[data-reduce-motion="true"] .a { transition: none; }\n`;
    expect(checkBuiltCss(both)).toEqual([]);
  });

  test("motion that only exists inside a no-preference block counts as the media query form", () => {
    const gated = '/* a/a.css */\n@media (prefers-reduced-motion: no-preference) { .a { transition: translate 110ms; } }\n[data-reduce-motion="true"] .a { transition: none; }\n';
    expect(checkBuiltCss(gated)).toEqual([]);
    const bare = "/* a/a.css */\n.a { transition: translate 110ms; }\n[data-reduce-motion=\"true\"] .a { transition: none; }\n";
    expect(checkBuiltCss(bare)).toEqual(["a/a.css: animates without a prefers-reduced-motion block"]);
  });
});
