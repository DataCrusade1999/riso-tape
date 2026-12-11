// Post-build gate for the optional 3D layer: three is an optional peer dependency, so nothing
// outside dist/three may import it, and dist/three/support.js (the capability gate an app loads
// before deciding to fetch three) may import nothing at all.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const THREE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)["']three(?:\/[^"']*)?["']/;
const ANY_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)["'][^"']+["']/;

function jsFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...jsFiles(p));
    else if (e.name.endsWith(".js")) out.push(p);
  }
  return out;
}

export function checkThreeDist(distDir) {
  const errors = [];
  const threeDir = join(distDir, "three");
  for (const f of ["index.js", "support.js", "riso-material.js"]) {
    if (!existsSync(join(threeDir, f))) errors.push(`missing dist/three/${f}`);
  }
  for (const file of jsFiles(distDir)) {
    const id = relative(distDir, file).replace(/\\/g, "/");
    if (id.startsWith("three/")) continue;
    if (THREE_IMPORT.test(readFileSync(file, "utf8"))) errors.push(`dist/${id} imports three; only dist/three may`);
  }
  const support = join(threeDir, "support.js");
  if (existsSync(support) && ANY_IMPORT.test(readFileSync(support, "utf8"))) {
    errors.push("dist/three/support.js imports a module; the capability gate must stand alone");
  }
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const errors = checkThreeDist(fileURLToPath(new URL("../dist", import.meta.url)));
  if (errors.length) {
    for (const e of errors) console.error(`check-three-dist: ${e}`);
    process.exit(1);
  }
  console.log("check-three-dist: ok");
}
