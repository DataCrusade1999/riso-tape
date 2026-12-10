// Checks for the Next 16 smoke (#86): CSS survives the build, the layer order holds in a real
// browser, server-safe components ship no client JavaScript.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { assert, styleOf, withPage } from "../browser.mjs";

function files(dir, ext) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p, ext));
    else if (p.endsWith(ext)) out.push(p);
  }
  return out;
}

export async function check({ dir, log }) {
  const staticDir = join(dir, ".next", "static");

  // 1. styles.css survives the production build (the sideEffects fix).
  const css = files(staticDir, ".css").map((f) => readFileSync(f, "utf8")).join("\n");
  for (const cls of [".rt-page", ".rt-grid", ".rt-wrap-list"]) {
    assert(css.includes(cls), `built CSS has no ${cls}: react/styles.css was dropped`);
  }
  log("styles.css rules are in the built CSS");

  // 2. Server-safe components ship no client JavaScript: their class names appear in no client chunk.
  const chunks = files(staticDir, ".js");
  const leaking = chunks.filter((f) => /rt-wrap-list|rt-page__box|rt-grid__item/.test(readFileSync(f, "utf8")));
  assert(leaking.length === 0, `server-safe components reached client chunks: ${leaking.join(", ")}`);
  log(`no layout code in ${chunks.length} client chunks (the ./react barrel pulled in nothing client-side)`);

  // 3. Layer order in a real browser.
  await withPage({ dir, command: "npm", args: ["run", "start"], url: "http://127.0.0.1:3100/" }, async (page) => {
    // A Tailwind utility on a component beats the component rule (margin: 0 on .rt-grid).
    const marginTop = await styleOf(page, "grid", "margin-top");
    assert(marginTop === "16px", `mt-4 on Grid gave margin-top ${marginTop}; the utilities layer should beat riso-tape`);
    // A component rule beats Preflight (which sets padding: 0 and display defaults).
    const padding = parseFloat(await styleOf(page, "page", "padding-left"));
    assert(Math.abs(padding - 50.4) < 1, `Page padding-left is ${padding}px at 1440, expected 50.4: Preflight beat riso-tape`);
    const display = await styleOf(page, "list", "display");
    assert(display === "flex", `WrapList display is ${display}, expected flex`);
    const columns = (await styleOf(page, "grid", "grid-template-columns")).trim().split(/\s+/).length;
    assert(columns === 12, `Grid has ${columns} columns at 1440, expected 12`);
  });
  log("Tailwind utility beats the component rule; the component rule beats Preflight");
}
