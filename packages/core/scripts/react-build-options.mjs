// tsdown options for the ./react export, shared by tsdown.react.config.mjs and the build test.
// One output module per source module (unbundle), so each keeps its own "use client" directive.
// A module is a client component when its source starts with "use client"; the banner re-emits
// the directive for exactly those output chunks, since bundlers drop module-level directives.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

export const CLIENT_DIRECTIVE = /^\s*["']use client["'];?/;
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

export function clientModules(srcDir) {
  return new Set(
    sourceFiles(srcDir)
      .filter((f) => CLIENT_DIRECTIVE.test(readFileSync(f, "utf8")))
      .map((f) => moduleId(srcDir, f)),
  );
}

export function reactBuildOptions({ srcDir, outDir, dts = true }) {
  const client = clientModules(srcDir);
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
    banner: ({ fileName }) => (client.has(fileName.replace(/\.[cm]?js$/, "")) ? '"use client";' : ""),
  };
}
