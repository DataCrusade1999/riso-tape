// Builds the editor's sandbox (/sandbox/) into public/: node sandbox/build.mjs
// One file per module name in index.html's import map, sharing chunks, so a page has one React.
import { cpSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { readKit } from "../play/kit.mjs";

process.env.NODE_ENV = "production"; // the names below are read from the build that ships
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "public", "sandbox");

const COMMONJS = { react: "react", "jsx-runtime": "react/jsx-runtime", "react-dom": "react-dom", "react-dom-client": "react-dom/client" };
/** React ships CommonJS, whose names a browser can't import, so list them. */
async function reexport(id) {
  const { default: all } = await import(id);
  const names = Object.keys(all).filter((name) => /^[A-Za-z_$][\w$]*$/.test(name) && name !== "default");
  return `import all from ${JSON.stringify(id)};\nexport default all;\nexport const { ${names.join(", ")} } = all;\n`;
}

rmSync(out, { recursive: true, force: true });
await build({
  absWorkingDir: here,
  entryPoints: { run: "./run.ts", "riso-tape": "@datacrusade1999/riso-tape/react", "riso-tape-three": "@datacrusade1999/riso-tape/three", "riso-tape-support": "@datacrusade1999/riso-tape/three/support", three: "three", ...Object.fromEntries(Object.keys(COMMONJS).map((file) => [file, `cjs:${file}`])) },
  plugins: [
    {
      name: "react-as-modules",
      setup({ onResolve, onLoad }) {
        onResolve({ filter: /^cjs:/ }, ({ path }) => ({ path: path.slice(4), namespace: "cjs" }));
        onLoad({ filter: /.*/, namespace: "cjs" }, async ({ path }) => ({ contents: await reexport(COMMONJS[path]), resolveDir: here }));
      },
    },
  ],
  outdir: join(out, "pkg"),
  bundle: true,
  splitting: true,
  format: "esm",
  minify: true,
  loader: { ".woff2": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
  target: ["chrome111", "safari16.4", "firefox128"],
  logOverride: { "ignored-directive": "silent" }, // "use client"
  logLevel: "warning",
});
cpSync(join(here, "index.html"), join(out, "index.html"));
// For the editor's suggestions and tips.
writeFileSync(join(out, "kit.json"), JSON.stringify(readKit()));
