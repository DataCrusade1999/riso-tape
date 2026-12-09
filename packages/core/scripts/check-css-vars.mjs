// Guards the component CSS against drift from the token build (docs/plans/react-components.md 1.3):
// - every var(--x) is a token (tokens.css), a grounds variable (grounds.css), the consumer input
//   --rt-display-font, or a private --_x declared in the same file or in src/react/styles/;
// - no var() inside an @media or @container condition (it is invalid there);
// - every px width in a query condition is a breakpoint, a stack breakpoint, a track minimum or twice one,
//   and in a max-width condition may also be one of those minus 1px.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const CONSUMER_INPUTS = new Set(["--rt-display-font"]);
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const declared = (css) => new Set([...stripComments(css).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const pxValues = (css, re) => [...css.matchAll(re)].map((m) => Number(m[1]));

export function allowedQueryWidths(tokenCss) {
  const base = [
    ...pxValues(tokenCss, /--rt-breakpoint-[\w-]+:\s*(\d+(?:\.\d+)?)px/g),
    ...pxValues(tokenCss, /--rt-[\w-]*stack-breakpoint:\s*(\d+(?:\.\d+)?)px/g),
  ];
  const tracks = pxValues(tokenCss, /--rt-layout-track-min-[\w-]+:\s*(\d+(?:\.\d+)?)px/g);
  const min = new Set([...base, ...tracks, ...tracks.map((t) => t * 2)]);
  const max = new Set([...min, ...[...min].map((v) => v - 1)]);
  return { min, max };
}

// files: { "button/button.css": "<css>", ... } relative to src/react.
export function checkCssVars({ files, tokenCss, groundsCss }) {
  const known = new Set([...declared(tokenCss), ...declared(groundsCss)]);
  const shared = new Set();
  for (const [rel, css] of Object.entries(files)) if (rel.startsWith("styles/")) for (const v of declared(css)) shared.add(v);
  const widths = allowedQueryWidths(tokenCss);
  const errors = [];

  for (const [rel, raw] of Object.entries(files)) {
    const css = stripComments(raw);
    const local = declared(css);
    for (const [, name] of css.matchAll(/var\(\s*(--[\w-]+)/g)) {
      const ok = name.startsWith("--_") ? local.has(name) || shared.has(name) : known.has(name) || CONSUMER_INPUTS.has(name);
      if (!ok) errors.push(`${rel}: var(${name}) is not defined by tokens.css, grounds.css or this file`);
    }
    for (const [, kind, prelude] of css.matchAll(/@(media|container)\b([^{]*)\{/g)) {
      if (/var\(/.test(prelude)) errors.push(`${rel}: var() inside an @${kind} condition: @${kind}${prelude.trim()}`);
      for (const [, feature, value] of prelude.matchAll(/\b(min|max)-width\s*:\s*(\d+(?:\.\d+)?)px/g)) {
        if (!widths[feature].has(Number(value))) errors.push(`${rel}: ${feature}-width: ${value}px in @${kind} is not a breakpoint or track width from tokens.json`);
      }
    }
  }
  return errors;
}

function cssFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...cssFiles(p));
    else if (e.name.endsWith(".css")) out.push(p);
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const src = join(root, "src/react");
  const files = Object.fromEntries(cssFiles(src).map((f) => [relative(src, f).replace(/\\/g, "/"), readFileSync(f, "utf8")]));
  const errors = checkCssVars({
    files,
    tokenCss: readFileSync(join(root, "dist/css/tokens.css"), "utf8"),
    groundsCss: readFileSync(join(root, "dist/css/grounds.css"), "utf8"),
  });
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log(`check-css-vars: ${Object.keys(files).length} files ok`);
}
