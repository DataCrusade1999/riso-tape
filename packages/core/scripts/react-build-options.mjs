// tsdown options for the ./react export, shared by tsdown.react.config.mjs and the build test.
// One output module per source module (unbundle), so each keeps its own "use client" directive.
// Rolldown keeps a module's leading "use client" in its own output chunk (checked by
// test/react-build.test.mjs), so no banner is needed; a banner would emit it twice.
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";

// True when the module's first statement is "use client". Comments may come before it (React allows that).
export function isClientSource(code) {
  const body = code.replace(/^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/, "");
  return /^["']use client["']/.test(body);
}
const SOURCE = /\.tsx?$/;
const NOT_ENTRY = /\.(test|stories)\.tsx?$/;

export function sourceFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...sourceFiles(p));
    else if (SOURCE.test(e.name) && !NOT_ENTRY.test(e.name) && !e.name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

// "button/button" for src/react/button/button.tsx: the output path without its extension.
export const moduleId = (srcDir, file) => relative(srcDir, file).replace(/\\/g, "/").replace(SOURCE, "");

export function reactBuildOptions({ srcDir, outDir, dts = true }) {
  return {
    entry: sourceFiles(srcDir),
    root: srcDir,
    outDir,
    format: "esm",
    platform: "neutral",
    unbundle: true,
    outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
    dts,
    sourcemap: true,
    clean: true,
    external: [/^react($|\/)/, /^react-dom($|\/)/, "radix-ui", "cmdk"],
  };
}
