import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../../../scripts/check-site.mjs", import.meta.url));

const html = (theme, icon = theme ?? "overprint") =>
  `<!doctype html><html lang="en"${theme ? ` data-theme="${theme}"` : ""}><head><link rel="icon" href="/favicon-${icon}.svg" type="image/svg+xml"></head><body></body></html>`;
const FILES = {
  "index.html": html(),
  "bands/index.html": html("bands"),
  "gazette/index.html": html("gazette"),
  "storybook/index.html": html(),
  "storybook/iframe.html": html(),
  "playground/index.html": html(),
  "type/index.html": html(),
  "grounds/index.html": html(),
  "tokens.css": "",
  "grounds.css": "",
  "favicon-overprint.svg": "",
  "favicon-bands.svg": "",
  "favicon-gazette.svg": "",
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

  it("fails when /bands/ has the wrong data-theme", () => {
    const res = run(tree({ "bands/index.html": html("gazette") }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("bands/index.html");
  });
});
