import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../../../scripts/check-site.mjs", import.meta.url));

const SITE = "https://riso-tape.ashutosh-pandey.is-a.dev";
const PATHS = { overprint: "/", bands: "/bands/", gazette: "/gazette/" };
const html = (theme, icon = theme ?? "overprint", path = PATHS[theme ?? "overprint"], body = "") =>
  `<!doctype html><html lang="en"${theme ? ` data-theme="${theme}"` : ""}><head><link rel="icon" href="/favicon-${icon}.svg" type="image/svg+xml"><meta name="description" content="A page"><link rel="canonical" href="${SITE}${path}"><meta property="og:image" content="${SITE}/share.png"></head><body>${body}</body></html>`;
const sitemap = (...paths) => `<urlset>${paths.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join("")}</urlset>`;
const FILES = {
  "index.html": html(),
  "bands/index.html": html("bands"),
  "gazette/index.html": html("gazette"),
  "docs/index.html": html(null, "overprint", "/docs/", '<a href="/storybook/?path=/docs/actions-button--docs">Button</a>'),
  "play/index.html": html(null, "overprint", "/play/"),
  "sandbox/index.html": '<!doctype html><html lang="en"><head><meta name="robots" content="noindex"></head></html>',
  "storybook/index.html": html(),
  "storybook/iframe.html": html(),
  "playground/index.html": html(null, "overprint", "/playground/"),
  "type/index.html": html(null, "overprint", "/type/"),
  "grounds/index.html": html(null, "overprint", "/grounds/"),
  "tokens.css": "",
  "grounds.css": "",
  "favicon-overprint.svg": "",
  "favicon-bands.svg": "",
  "favicon-gazette.svg": "",
  "robots.txt": "",
  "search.json": "[]",
  "sitemap.xml": sitemap("/", "/bands/", "/gazette/", "/docs/", "/play/", "/storybook/", "/playground/", "/type/", "/grounds/"),
};

const dirs = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

function tree(overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), "riso-site-check-"));
  dirs.push(dir);
  for (const [path, body] of Object.entries({ ...FILES, ...overrides })) {
    if (body === null) continue;
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  writeFileSync(join(dir, "share.png"), "");
  mkdirSync(join(dir, "storybook"), { recursive: true });
  writeFileSync(join(dir, "storybook/index.json"), JSON.stringify({ entries: { "actions-button--docs": {} } }));
  return dir;
}

const run = (dir) => spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });

describe("check-site", () => {
  it("passes on a complete tree", () => {
    expect(run(tree()).status).toBe(0);
  });

  it.each(Object.keys(FILES))("fails naming a missing %s", (path) => {
    const res = run(tree({ [path]: null }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(path);
  });

  // The repo's package.json always says 0.1.0; only the release workflow stamps the real version (#320).
  it.each(["index.html", "bands/index.html", "gazette/index.html"])("fails when %s prints the unstamped version", (path) => {
    const res = run(tree({ [path]: FILES[path].replace("<body>", "<body>Version <!-- -->0.1.0") }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(`${path}: prints the unstamped version 0.1.0`);
  });

  it("fails when the root page carries a data-theme", () => {
    const res = run(tree({ "index.html": html("bands") }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("index.html");
  });

  it.each([
    ["index.html", null, "overprint"],
    ["bands/index.html", "bands", "bands"],
    ["gazette/index.html", "gazette", "gazette"],
  ])("fails when %s links the wrong favicon", (path, theme) => {
    const res = run(tree({ [path]: html(theme, "other") }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(`${path}: no <link rel="icon">`);
  });

  it.each([
    ["the sitemap names a page that is not there", { "sitemap.xml": sitemap("/docs/nope/") }, "/docs/nope/ is not a page"],
    ["the sitemap leaves out a page", { "sitemap.xml": sitemap("/", "/bands/", "/gazette/", "/docs/", "/play/", "/storybook/", "/playground/", "/grounds/") }, "type/index.html: not in the sitemap"],
    ["the sitemap leaves out a docs page", { "docs/link/index.html": html(null, "overprint", "/docs/link/") }, "docs/link/index.html: not in the sitemap"],
    ["the sitemap is empty", { "sitemap.xml": sitemap() }, "lists no pages"],
    ["a page gives another page's address", { "docs/index.html": html(null, "overprint", "/") }, "docs/index.html: canonical address is"],
    ["a page has no description", { "docs/index.html": FILES["docs/index.html"].replace('content="A page"', 'content=""') }, "docs/index.html: no description"],
    ["a share picture is missing", { "docs/index.html": FILES["docs/index.html"].replace("share.png", "gone.png") }, "gone.png is not a file"],
    ["a docs page links to a story that is gone", { "docs/index.html": FILES["docs/index.html"].replace("actions-button", "old-button") }, "old-button--docs"],
  ])("fails when %s", (_, files, message) => {
    const res = run(tree(files));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(message);
  });

  it("fails when /bands/ has the wrong data-theme", () => {
    const res = run(tree({ "bands/index.html": html("gazette") }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("bands/index.html");
  });
});
