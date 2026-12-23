// Guards the component CSS against drift from the token build (docs/plans/react-components.md 1.3):
// - every var(--x) is a token (tokens.css), a grounds variable (grounds.css), the consumer input
//   --rt-display-font, or a private --_x declared in the same file or in src/react/styles/;
// - no var() inside an @media or @container condition (it is invalid there);
// - every px width in a query condition is a breakpoint, a stack breakpoint, a track minimum or twice one,
//   and in a max-width condition may also be one of those minus 1px;
// - pink never carries text (DESIGN.md 1 rule 2): no color, -webkit-text-fill-color or caret-color whose
//   var() chain reaches --rt-ink-pink or --rt-ink-pink-tint (fills, shadows and underlines stay allowed);
// - there is no green in Overprint (DESIGN.md 2.1): no colour token with a green hue (#150). Bands
//   (DESIGN.md 13.3) uses teal for OK and Gazette (DESIGN.md 14.5) has its own palette, so their
//   primitives (--rt-band-*, --rt-gazette-*) and their [data-theme] blocks are out of scope, as are the
//   shared data inks (--rt-data-*, DESIGN.md 14.3), which carry data, never status.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const CONSUMER_INPUTS = new Set(["--rt-display-font"]);
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const declared = (css) => new Set([...stripComments(css).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const pxValues = (css, re) => [...css.matchAll(re)].map((m) => Number(m[1]));

const PINK = new Set(["--rt-ink-pink", "--rt-ink-pink-tint"]);
const TEXT_COLOUR = /(?:^|[;{\s])(color|-webkit-text-fill-color|caret-color)\s*:\s*([^;}]+)/gi; // property names are case-insensitive

// Every value each custom property takes, across all blocks (light, dark, grounds).
function valuesOf(css) {
  const map = new Map();
  for (const [, name, value] of stripComments(css).matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) {
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(value.trim());
  }
  return map;
}

function reachesPink(value, maps, seen = new Set()) {
  for (const [, name] of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (PINK.has(name)) return true;
    if (seen.has(name)) continue;
    seen.add(name);
    for (const map of maps) for (const v of map.get(name) ?? []) if (reachesPink(v, maps, seen)) return true;
  }
  return false;
}

function hsl(hex) {
  // #rgb and #rgba use one digit per channel, #rrggbb and #rrggbbaa two; alpha is ignored.
  const short = hex.length === 4 || hex.length === 5;
  const n = short ? Array.from(hex.slice(1, 4), (c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [r, g, b] = n.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h: (h + 360) % 360, s, l };
}

const THEME_BLOCK = /\[data-theme=["']?(?:bands|gazette)["']?\](?::where\(\[data-scheme=["']?dark["']?\]\))?\s*\{[^}]*\}/g;
const isThemeToken = (name) => ["--rt-band-", "--rt-gazette-", "--rt-data-"].some((p) => name.startsWith(p));

/** Overprint colour tokens whose hue reads as green (90° to 160°, not near-grey or near-white; dark greens count too). */
export function greenTokens(tokenCss) {
  const out = [];
  for (const [, name, hex] of stripComments(tokenCss).replace(THEME_BLOCK, "").matchAll(/(--[\w-]+)\s*:\s*(#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b)/g)) {
    if (isThemeToken(name)) continue;
    const { h, s, l } = hsl(hex);
    if (h >= 90 && h <= 160 && s >= 0.15 && l < 0.95) out.push(`${name}: ${hex} is green (hue ${Math.round(h)}°); DESIGN.md 2.1 has no green`);
  }
  return out;
}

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

/** Leaves out rules for the second ink of an out-of-register title: an aria-hidden copy, so it may be pink (DESIGN.md 2.5). */
const withoutGhosts = (css) =>
  css.replace(/([^{};]+)\{[^{}]*\}/g, (rule, sel) => (sel.split(",").every((s) => /\.rt-title__ghost(\[[^\]]*\])*$/.test(s.trim())) ? "" : rule));

// files: { "button/button.css": "<css>", ... } relative to src/react.
export function checkCssVars({ files, tokenCss, groundsCss }) {
  const known = new Set([...declared(tokenCss), ...declared(groundsCss)]);
  const shared = new Set();
  for (const [rel, css] of Object.entries(files)) if (rel.startsWith("styles/")) for (const v of declared(css)) shared.add(v);
  const widths = allowedQueryWidths(tokenCss);
  const errors = [...greenTokens(tokenCss)];
  const sharedValues = valuesOf(Object.entries(files).filter(([rel]) => rel.startsWith("styles/")).map(([, css]) => css).join("\n"));
  const globalMaps = [valuesOf(tokenCss), valuesOf(groundsCss), sharedValues];

  for (const [rel, raw] of Object.entries(files)) {
    const css = stripComments(raw);
    const local = declared(css);
    const maps = [valuesOf(css), ...globalMaps];
    for (const [, prop, value] of withoutGhosts(css).matchAll(TEXT_COLOUR)) {
      if (reachesPink(value, maps)) errors.push(`${rel}: ${prop}: ${value.trim()} sets pink as a text colour; pink never carries text (DESIGN.md 1 rule 2)`);
    }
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
