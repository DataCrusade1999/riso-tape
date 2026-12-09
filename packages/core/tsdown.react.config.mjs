import { defineConfig } from "tsdown";
import { fileURLToPath } from "node:url";
import { reactBuildOptions } from "./scripts/react-build-options.mjs";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  ...reactBuildOptions({ srcDir: here("./src/react"), outDir: here("./dist/react") }),
  tsconfig: here("./tsconfig.react.json"),
});
