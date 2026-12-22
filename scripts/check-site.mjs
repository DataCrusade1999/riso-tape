// Checks the assembled public site (#302): node scripts/check-site.mjs <siteDir>
// Exits 1 with one message per missing or wrong item.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/check-site.mjs <siteDir>");
  process.exit(2);
}
const root = resolve(dir);

// Pages that must exist; `theme` is the data-theme the <html> tag must carry (null: none).
const PAGES = [
  { path: "index.html", theme: null },
  { path: "bands/index.html", theme: "bands" },
  { path: "gazette/index.html", theme: "gazette" },
  { path: "storybook/index.html" },
  { path: "storybook/iframe.html" },
  { path: "playground/index.html" },
  { path: "type/index.html" },
  { path: "grounds/index.html" },
];
const FILES = ["tokens.css", "grounds.css", "favicon-overprint.svg", "favicon-bands.svg", "favicon-gazette.svg"];

const problems = [];
for (const path of [...PAGES.map((p) => p.path), ...FILES]) {
  if (!existsSync(join(root, path))) problems.push(`missing ${path}`);
}
for (const { path, theme } of PAGES) {
  if (theme === undefined || !existsSync(join(root, path))) continue;
  const htmlTag = /<html\b[^>]*>/i.exec(readFileSync(join(root, path), "utf8"))?.[0] ?? "";
  const found = /\bdata-theme="([^"]*)"/.exec(htmlTag)?.[1] ?? null;
  if (found !== theme) problems.push(`${path}: <html> data-theme is ${found ?? "absent"}, expected ${theme ?? "absent"}`);
}

// The packed package says 0.1.0 until the release workflow stamps it, so a theme page must not print it (#320).
for (const { path, theme } of PAGES) {
  if (theme === undefined || !existsSync(join(root, path))) continue;
  if (/\b0\.1\.0\b/.test(readFileSync(join(root, path), "utf8"))) problems.push(`${path}: prints the unstamped version 0.1.0`);
}

// Each theme page links its own favicon.
for (const { path, theme } of PAGES) {
  if (theme === undefined || !existsSync(join(root, path))) continue;
  const want = `/favicon-${theme ?? "overprint"}.svg`;
  const hrefs = [...readFileSync(join(root, path), "utf8").matchAll(/<link\b[^>]*>/gi)]
    .map((m) => m[0])
    .filter((tag) => /\brel="(?:shortcut )?icon"/i.test(tag))
    .map((tag) => /\bhref="([^"]*)"/.exec(tag)?.[1]);
  if (!hrefs.includes(want)) problems.push(`${path}: no <link rel="icon"> to ${want} (found ${hrefs.join(", ") || "none"})`);
}

if (problems.length) {
  for (const p of problems) console.error(`check-site: ${p}`);
  process.exit(1);
}
console.log(`check-site: ${PAGES.length + FILES.length} items ok in ${dir}`);
