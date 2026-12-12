// Fails when the lazy Scene chunk is over the gzip budget in tokens.json (three.chunk-gzip-kb,
// DESIGN.md 4.1; #163). Run after `npm run build`.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const tokens = JSON.parse(readFileSync(new URL("../../tokens/tokens.json", import.meta.url), "utf8"));
const budget = tokens.three["chunk-gzip-kb"].$value;
const assets = new URL("../dist/assets/", import.meta.url);
const chunks = readdirSync(assets).filter((f) => /^Scene-.*\.js$/.test(f));
if (chunks.length !== 1) {
  console.error(`Expected one Scene-*.js chunk in dist/assets, found ${chunks.length}: ${chunks.join(", ") || "none"}.`);
  process.exit(1);
}
const kb = gzipSync(readFileSync(new URL(chunks[0], assets))).length / 1000;
const line = `${chunks[0]}: ${kb.toFixed(2)} kB gzip, budget ${budget} kB`;
if (kb > budget) {
  console.error(`${line}: over budget.`);
  process.exit(1);
}
console.log(`${line}: ok.`);
