// Fails when the 3D a page loads is over the gzip budget in tokens.json (three.chunk-gzip-kb,
// DESIGN.md 4.1; #163): each lazy scene with every chunk that only it brings in. Run after
// `npm run build`, which writes the manifest.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const read = (path) => readFileSync(new URL(path, import.meta.url));
const budget = JSON.parse(read("../../tokens/tokens.json")).three["chunk-gzip-kb"].$value;
const manifest = JSON.parse(read("../dist/.vite/manifest.json"));

/** The chunk and everything it imports, by manifest key. */
const closure = (key, seen = new Set()) => {
  if (!seen.has(key)) {
    seen.add(key);
    for (const next of manifest[key].imports ?? []) closure(next, seen);
  }
  return seen;
};
const kb = (key) => gzipSync(read(`../dist/${manifest[key].file}`)).length / 1000;

const pages = Object.keys(manifest).filter((key) => manifest[key].isEntry);
const scenes = pages.flatMap((page) => (manifest[page].dynamicImports ?? []).map((scene) => ({ page, scene })));
if (scenes.length !== pages.length) {
  console.error(`Expected one lazy scene a page, found ${scenes.length} on ${pages.length} pages.`);
  process.exit(1);
}
for (const { page, scene } of scenes) {
  const first = closure(page);
  const total = [...closure(scene)].filter((key) => !first.has(key)).reduce((sum, key) => sum + kb(key), 0);
  const line = `${page}, ${scene}: ${total.toFixed(2)} kB gzip, budget ${budget} kB`;
  if (total > budget) {
    console.error(`${line}: over budget.`);
    process.exitCode = 1;
  } else console.log(`${line}: ok.`);
}
