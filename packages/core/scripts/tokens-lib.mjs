// Shared helpers: read tokens.json, walk leaves, resolve aliases, name CSS variables.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const TOKENS_PATH = fileURLToPath(new URL("../../../tokens/tokens.json", import.meta.url));
export const PREFIX = "--rt-";

export function loadTokens(path = TOKENS_PATH) {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Every token leaf as { path: string[], token, type }, in file order. $type is inherited from groups. */
export function leaves(tree) {
  const out = [];
  (function walk(node, path, inheritedType) {
    if (node === null || typeof node !== "object" || Array.isArray(node)) return;
    if ("$value" in node) {
      out.push({ path, token: node, type: node.$type ?? inheritedType });
      return;
    }
    const type = node.$type ?? inheritedType;
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith("$")) walk(child, [...path, key], type);
    }
  })(tree, [], undefined);
  return out;
}

export function getToken(tree, dotted) {
  let node = tree;
  for (const key of dotted.split(".")) {
    node = node?.[key];
    if (node === undefined) return undefined;
  }
  return node && typeof node === "object" && "$value" in node ? node : undefined;
}

/**
 * DTCG 2025.10 object values as CSS text: a colour gives its hex, a dimension or duration
 * gives value plus unit ({ value: 16, unit: "px" } is "16px"). Composites (shadow,
 * typography) and arrays are walked; strings, numbers and aliases are returned as they are.
 */
export function cssValue(v) {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(cssValue);
  if ("colorSpace" in v) {
    if (typeof v.hex !== "string") throw new Error(`Colour without a hex fallback: ${JSON.stringify(v)}`);
    return v.hex;
  }
  if (typeof v.value === "number" && typeof v.unit === "string" && Object.keys(v).length === 2) return `${v.value}${v.unit}`;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cssValue(x)]));
}

/** Follow {alias} chains until a concrete value, as CSS text (cssValue). Throws on a missing target or a cycle. */
export function resolveValue(tree, dotted, seen = []) {
  if (seen.includes(dotted)) throw new Error(`Alias cycle: ${[...seen, dotted].join(" -> ")}`);
  const token = getToken(tree, dotted);
  if (!token) throw new Error(`Unknown token path: ${dotted}`);
  const value = token.$value;
  const m = typeof value === "string" ? value.match(/^\{([^}]+)\}$/) : null;
  return m ? resolveValue(tree, m[1], [...seen, dotted]) : cssValue(value);
}

/** Role sets under `color`: light is :root, the others override it where SCOPES says. */
export const THEMES = ["light", "dark", "bands", "bands-dark", "gazette", "gazette-dark"];

/** Where a dark form applies. Overprint's is a theme of its own name; the others add a scheme to theirs. */
export const DARK_SCOPES = {
  dark: '[data-theme="dark"]',
  "bands-dark": '[data-theme="bands"]:where([data-scheme="dark"])',
  "gazette-dark": '[data-theme="gazette"]:where([data-scheme="dark"])',
};

/** The theme a token path belongs to: a THEMES name for a role, undefined for everything else. */
export const themeOf = (path) => (path[0] === "color" && THEMES.includes(path[1]) ? path[1] : undefined);

/**
 * CSS variable name for a token path. The role sets (THEMES) share one name, with the theme segment
 * dropped, so each theme's block can override what :root sets.
 */
export function varName(path) {
  const p = themeOf(path) ? [path[0], ...path.slice(2)] : path;
  return PREFIX + p.join("-");
}

export const isDark = (path) => themeOf(path) === "dark";

/**
 * Deprecated tokens (DTCG $deprecated) as a Map of dotted path to message. A group's
 * $deprecated applies to every token under it; a token's own $deprecated (false included)
 * overrides the group's. `true` gives the message "Deprecated."; a string is the message.
 */
export function deprecations(tree) {
  const out = new Map();
  (function walk(node, path, inherited) {
    if (node === null || typeof node !== "object" || Array.isArray(node)) return;
    const own = "$deprecated" in node ? node.$deprecated : inherited;
    if ("$value" in node) {
      if (own === true) out.set(path.join("."), "Deprecated.");
      else if (typeof own === "string" && own !== "") out.set(path.join("."), own);
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith("$")) walk(child, [...path, key], own);
    }
  })(tree, [], undefined);
  return out;
}

/** Every {alias} target named anywhere in a token value (composites and arrays included). */
export function aliasTargets(v) {
  if (typeof v === "string") return [...v.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
  if (v === null || typeof v !== "object") return [];
  return Object.values(v).flatMap(aliasTargets);
}

/**
 * Check deprecations: a live (not deprecated) token that aliases a deprecated one is an
 * error, since removing the deprecated token would break it. Returns the deprecation map.
 */
export function checkDeprecations(tree) {
  const deprecated = deprecations(tree);
  const errors = [];
  for (const { path, token } of leaves(tree)) {
    const dotted = path.join(".");
    if (deprecated.has(dotted)) continue;
    for (const target of aliasTargets(token.$value)) {
      if (deprecated.has(target)) errors.push(`${dotted} aliases the deprecated token ${target} (${deprecated.get(target)})`);
    }
  }
  if (errors.length) throw new Error(`Live tokens alias deprecated ones:\n  ${errors.join("\n  ")}`);
  return deprecated;
}
