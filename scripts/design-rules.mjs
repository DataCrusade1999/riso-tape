// The colour rules as plain functions, for the package's CSS check (packages/core/scripts/check-css-vars.mjs)
// and the code editor's tips (apps/site/play/tips.ts). It imports nothing, so it runs in a browser too.

/** Takes CSS or TypeScript comments out. */
export const stripComments = (/** @type {string} */ css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** The two pinks. Pink never carries text (DESIGN.md 1 rule 2). */
export const PINK = new Set(["--rt-ink-pink", "--rt-ink-pink-tint"]);

/**
 * Every value each custom property takes, across all blocks (light, dark, grounds).
 * @param {string} css
 * @returns {Map<string, string[]>}
 */
export function valuesOf(css) {
  const map = new Map();
  for (const [, name, value] of stripComments(css).matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) {
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(value.trim());
  }
  return map;
}

/**
 * True when a value's var() chain reaches pink.
 * @param {string} value
 * @param {Map<string, string[]>[]} maps
 * @param {Set<string>} seen
 * @returns {boolean}
 */
export function reachesPink(value, maps, seen = new Set()) {
  for (const [, name] of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (PINK.has(name)) return true;
    if (seen.has(name)) continue;
    seen.add(name);
    for (const map of maps) for (const v of map.get(name) ?? []) if (reachesPink(v, maps, seen)) return true;
  }
  return false;
}

/** @param {string} hex */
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

/**
 * The hue of a hex colour that reads as green (90° to 160°, not near-grey or near-white; dark greens count
 * too), or null. Overprint has no green (DESIGN.md 2.1).
 * @param {string} hex
 */
export function greenHue(hex) {
  const { h, s, l } = hsl(hex);
  return h >= 90 && h <= 160 && s >= 0.15 && l < 0.95 ? Math.round(h) : null;
}
