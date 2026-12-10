// Checks for the Vite smoke without Tailwind (#87): styles in the built CSS, one React,
// components laid out, and no style leaking onto a plain button outside the components.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assert, styleOf, withPage } from "../browser.mjs";

const PROPS = [
  "font-family", "font-size", "color", "background-color", "padding-top", "padding-left",
  "border-top-width", "border-top-style", "margin-top", "box-sizing", "line-height",
];

export async function check({ dir, log }) {
  // 1. Styles are in the built CSS.
  const assets = join(dir, "dist", "assets");
  const css = readdirSync(assets).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(assets, f), "utf8")).join("\n");
  for (const cls of [".rt-page", ".rt-grid", ".rt-wrap-list", "--rt-color-text-primary"]) {
    assert(css.includes(cls), `built CSS has no ${cls}`);
  }
  log("tokens.css and react/styles.css are in the built CSS");

  // 2. Only one copy of React: the package must not bring its own.
  const tree = JSON.parse(execFileSync("npm", ["ls", "react", "--all", "--json"], { cwd: dir, encoding: "utf8", shell: process.platform === "win32" }));
  const versions = new Set();
  (function walk(node) {
    for (const [name, dep] of Object.entries(node.dependencies ?? {})) {
      if (name === "react") versions.add(`${dep.version}${dep.deduped ? "" : " (installed)"}`);
      walk(dep);
    }
  })(tree);
  const installed = [...versions].filter((v) => v.endsWith("(installed)"));
  assert(installed.length === 1, `expected one installed react, found: ${[...versions].join(", ")}`);
  log(`one React: ${installed[0]}`);

  // 3. In a browser: the components are laid out, and a plain button is untouched.
  const reference = await withPage({ dir, command: "npm", args: ["run", "start"], url: "http://127.0.0.1:3200/bare.html" }, (page) =>
    Promise.all(PROPS.map((p) => styleOf(page, "plain", p))),
  );
  await withPage({ dir, command: "npm", args: ["run", "start"], url: "http://127.0.0.1:3200/" }, async (page) => {
    const columns = (await styleOf(page, "grid", "grid-template-columns")).trim().split(/\s+/).length;
    assert(columns === 12, `Grid has ${columns} columns at 1440, expected 12`);
    assert((await styleOf(page, "list", "display")) === "flex", "WrapList is not display: flex");
    const padding = parseFloat(await styleOf(page, "page", "padding-left"));
    assert(Math.abs(padding - 50.4) < 1, `Page padding-left is ${padding}px at 1440, expected 50.4`);
    const styled = await Promise.all(PROPS.map((p) => styleOf(page, "plain", p)));
    const diff = PROPS.flatMap((p, i) => (styled[i] === reference[i] ? [] : [`${p}: ${reference[i]} -> ${styled[i]}`]));
    assert(diff.length === 0, `riso-tape CSS changed a plain <button>: ${diff.join("; ")}`);
  });
  log("components laid out; a plain <button> outside them is untouched");
}
