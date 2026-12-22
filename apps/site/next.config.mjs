/** @type {import("next").NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  // The app has several root layouts and no app/layout.tsx, so the 404 is app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  // `import source from "./screen.tsx?raw"` gives the file's text, so the code a page shows is the code it runs.
  turbopack: { rules: { "*.tsx": { condition: { query: "?raw" }, type: "text" } } },
};
