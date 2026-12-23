import { fileURLToPath } from "node:url";

/** @type {import("next").NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  // The app has several root layouts and no app/layout.tsx, so the 404 is app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  // `import source from "./screen.tsx?raw"` gives the file's text, so the code a page shows is the code it runs.
  // The root is the repo, as play/tips.ts reads scripts/design-rules.mjs.
  turbopack: {
    root: fileURLToPath(new URL("../..", import.meta.url)),
    rules: { "*.tsx": { condition: { query: "?raw" }, type: "text" } },
  },
};
