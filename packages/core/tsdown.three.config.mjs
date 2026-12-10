// The ./three and ./three/support exports. three stays external: it is an optional peer dependency.
import { defineConfig } from "tsdown";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  entry: [here("./src/three/index.ts"), here("./src/three/support.ts"), here("./src/three/riso-material.ts")],
  root: here("./src/three"),
  outDir: here("./dist/three"),
  tsconfig: here("./tsconfig.three.json"),
  format: "esm",
  platform: "neutral",
  unbundle: true,
  outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
  dts: true,
  sourcemap: true,
  clean: true,
  external: [/^three($|\/)/],
});
