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

/** Follow {alias} chains until a concrete value. Throws on a missing target or a cycle. */
export function resolveValue(tree, dotted, seen = []) {
  if (seen.includes(dotted)) throw new Error(`Alias cycle: ${[...seen, dotted].join(" -> ")}`);
  const token = getToken(tree, dotted);
  if (!token) throw new Error(`Unknown token path: ${dotted}`);
  const value = token.$value;
  const m = typeof value === "string" ? value.match(/^\{([^}]+)\}$/) : null;
  return m ? resolveValue(tree, m[1], [...seen, dotted]) : value;
}

/**
 * CSS variable name for a token path. color.light.* and color.dark.* share one name
 * (the theme segment is dropped) so [data-theme="dark"] can override what :root sets.
 */
export function varName(path) {
  const p = path[0] === "color" && (path[1] === "light" || path[1] === "dark") ? [path[0], ...path.slice(2)] : path;
  return PREFIX + p.join("-");
}

export const isDark = (path) => path[0] === "color" && path[1] === "dark";
