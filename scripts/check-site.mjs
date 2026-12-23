// Checks the assembled public site (#302): node scripts/check-site.mjs <siteDir>
// Exits 1 with one message per missing or wrong item.
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
  { path: "docs/index.html", theme: null },
  { path: "play/index.html", theme: null },
  { path: "sandbox/index.html" },
  { path: "storybook/index.html" },
  { path: "storybook/iframe.html" },
  { path: "playground/index.html" },
  { path: "type/index.html" },
  { path: "grounds/index.html" },
];
const FILES = ["tokens.css", "grounds.css", "favicon-overprint.svg", "favicon-bands.svg", "favicon-gazette.svg", "robots.txt", "sitemap.xml", "search.json"];
const SITE = "https://riso-tape.ashutosh-pandey.is-a.dev"; // also in apps/site/lib/page-meta.ts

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

// Every address in the sitemap is a page here, says it is the one to list, and has a share picture. This covers every docs page.
const read = (path) => (existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : "");
const addresses = [...read("sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
if (addresses.length === 0) problems.push("sitemap.xml: lists no pages");
const stories = new Set(Object.keys(JSON.parse(read("storybook/index.json") || "{}").entries ?? {}));
for (const address of addresses) {
  const path = address.replace(SITE, "").replace(/^\//, "").replace(/(^|\/)$/, "$1index.html");
  const page = read(path);
  if (!page) {
    problems.push(`sitemap.xml: ${address} is not a page of the site`);
    continue;
  }
  if (path.startsWith("storybook/")) continue; // Storybook writes its own head
  const tags = page.match(/<(?:link|meta)\b[^>]*>/g) ?? [];
  const value = (name, attr) => new RegExp(`\\b${attr}="([^"]*)"`).exec(tags.find((tag) => tag.includes(`"${name}"`)) ?? "")?.[1];
  if (value("canonical", "href") !== address) problems.push(`${path}: canonical address is ${value("canonical", "href") ?? "absent"}, expected ${address}`);
  if (!value("description", "content")) problems.push(`${path}: no description`);
  const picture = value("og:image", "content");
  if (!picture?.startsWith(`${SITE}/`) || !existsSync(join(root, picture.slice(SITE.length)))) problems.push(`${path}: share picture ${picture ?? "absent"} is not a file of the site`);
  for (const [, id] of page.matchAll(/href="\/storybook\/\?path=\/docs\/([^"&]+)"/g)) {
    if (!stories.has(id)) problems.push(`${path}: links to a Storybook page that does not exist, ${id}`);
  }
}

// And the other way round: every page is in the sitemap, unless it asks search engines to leave it out.
for (const file of readdirSync(root, { recursive: true })) {
  const path = file.replaceAll("\\", "/");
  if (!path.endsWith(".html") || (path.startsWith("storybook/") && path !== "storybook/index.html")) continue;
  const address = `${SITE}/${path.replace(/(^|\/)index\.html$/, "$1")}`;
  if (!addresses.includes(address) && !/<meta\b[^>]*"noindex/.test(read(path))) problems.push(`${path}: not in the sitemap`);
}

if (problems.length) {
  for (const p of problems) console.error(`check-site: ${p}`);
  process.exit(1);
}
console.log(`check-site: ${PAGES.length + FILES.length} items ok in ${dir}`);
