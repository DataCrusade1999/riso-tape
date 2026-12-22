import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    // Build and redirect tests run in node; the component tests opt in to jsdom with a docblock.
    environment: "node",
    setupFiles: ["test/setup.ts"],
    testTimeout: 30_000,
    include: ["test/**/*.test.{mjs,ts,tsx}", "components/**/*.test.{ts,tsx}", "screens/**/*.test.{ts,tsx}"],
  },
});
