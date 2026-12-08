// WCAG 2.x contrast check. Pairs live in contrast-pairs.json as token paths and are
// computed from the resolved token values, so the spec table cannot drift from tokens.
// Usage: node scripts/contrast.mjs [pairs.json] [tokens.json]
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadTokens, resolveValue, TOKENS_PATH } from "./tokens-lib.mjs";

const DEFAULT_PAIRS = fileURLToPath(new URL("../contrast-pairs.json", import.meta.url));
const DRIFT_TOLERANCE = 0.015; // the spec rounds to two decimals

export function parseHex(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex));
  if (!m) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function ratio(rgbA, rgbB) {
  const [hi, lo] = [luminance(rgbA), luminance(rgbB)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// Source-over at `alpha`, or multiply (DESIGN.md 3.7: the row bar is a pink multiply bar) at `alpha`.
const mix = (top, under, alpha, blend) =>
  top.map((c, i) => {
    const layer = blend === "multiply" ? (c * under[i]) / 255 : c;
    return layer * alpha + under[i] * (1 - alpha);
  });

/**
 * A colour is a token path, { color, alpha, over, blend? } (a translucent ink over another colour),
 * { ground, role } (that role of a ground, e.g. its link ink) or { ground, screen: true }: the
 * ground's dot ink at the dither shade it uses, over its surface, read from the same tokens
 * css/grounds.css uses. A screen with no shade prints opaque dots, so alpha 1.
 */
function resolveColour(tree, spec) {
  if (typeof spec === "string") return parseHex(resolveValue(tree, spec));
  if (spec.ground) {
    const ground = tree.ground[spec.ground];
    if (!ground) throw new Error(`No ground named ${spec.ground}`);
    const path = (role) => `ground.${spec.ground}.${role}`;
    if (!spec.screen) return parseHex(resolveValue(tree, path(spec.role)));
    const screen = ground.surface.$extensions?.["riso-tape"]?.screen;
    if (!screen || screen.second) throw new Error(`Ground ${spec.ground} has no single-ink screen`);
    const alpha = screen.shade ? Number(resolveValue(tree, `dither.shade.${screen.shade}`)) : 1;
    if (!(alpha >= 0 && alpha <= 1)) throw new Error(`dither.shade.${screen.shade} is not an opacity from 0 to 1`);
    return mix(parseHex(resolveValue(tree, path("dot"))), parseHex(resolveValue(tree, path("surface"))), alpha);
  }
  return mix(parseHex(resolveValue(tree, spec.color)), parseHex(resolveValue(tree, spec.over)), spec.alpha, spec.blend);
}

/**
 * Pair fields: id, fg, bg, spec (ratio printed in DESIGN.md 2.3), use (what the spec allows),
 * min (gate; 4.5 text, 3 large text or non-text), banned (true: documented as unusable, printed
 * but not gated; the pair is there so its ratio is still checked against the spec).
 */
export function checkPairs(pairs, tree) {
  return pairs.map((p) => {
    if (!p.banned && typeof p.min !== "number") throw new Error(`Pair "${p.id}" is gated but has no numeric min; set min or banned: true`);
    const computed = ratio(resolveColour(tree, p.fg), resolveColour(tree, p.bg));
    const drift = Math.abs(computed - p.spec);
    const gated = !p.banned;
    const belowMin = gated && computed < p.min;
    const specDrift = drift > DRIFT_TOLERANCE;
    return { ...p, computed, drift, status: p.banned ? (specDrift ? "DRIFT" : "banned") : belowMin ? "FAIL" : specDrift ? "DRIFT" : "pass" };
  });
}

const fmt = (n) => n.toFixed(2);
export function formatTable(results) {
  const rows = results.map((r) => [
    r.status,
    r.id,
    r.banned ? "-" : String(r.min),
    fmt(r.computed),
    fmt(r.spec),
    r.use,
  ]);
  const head = ["status", "pair", "min", "ratio", "spec", "use"];
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells) => cells.map((c, i) => c.padEnd(widths[i])).join("  ").trimEnd();
  return [line(head), line(widths.map((w) => "-".repeat(w))), ...rows.map(line)].join("\n");
}

export function run(pairsPath = DEFAULT_PAIRS, tokensPath = TOKENS_PATH) {
  const pairs = JSON.parse(readFileSync(pairsPath, "utf8"));
  const results = checkPairs(pairs, loadTokens(tokensPath));
  console.log(formatTable(results));
  const bad = results.filter((r) => r.status === "FAIL" || r.status === "DRIFT");
  const count = (s) => results.filter((r) => r.status === s).length;
  console.log(`\n${results.length} pairs: ${count("pass")} pass, ${count("banned")} banned (not gated), ${bad.length} failing`);
  for (const r of bad) {
    console.error(
      r.status === "FAIL"
        ? `FAIL ${r.id}: ${fmt(r.computed)} is below the required ${r.min}`
        : `DRIFT ${r.id}: DESIGN.md says ${fmt(r.spec)}, the tokens give ${fmt(r.computed)}`,
    );
  }
  return bad.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = run(process.argv[2], process.argv[3]);
  } catch (e) {
    console.error(`contrast: ${e.message}`);
    process.exitCode = 1;
  }
}
