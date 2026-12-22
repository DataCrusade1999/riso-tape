import { defineConfig } from "vitest/config";
import { ciReporters } from "../../.github/scripts/test-summary.mjs";

export default defineConfig({
  test: {
    ...ciReporters("riso-tape package"),
    // Runs once per test run (Vitest 5 does not inherit a root globalSetup into projects).
    globalSetup: ["test/global-setup.mjs"],
    projects: [
      {
        test: {
          name: "node",
          environment: "node",
          include: ["test/**/*.test.{mjs,js}"],
        },
      },
      {
        oxc: { jsx: { runtime: "automatic" } },
        test: {
          name: "react",
          environment: "jsdom",
          include: ["src/react/**/*.test.{ts,tsx}", "test/react/**/*.test.{ts,tsx}"],
          setupFiles: ["test/react/setup.ts"],
        },
      },
      {
        test: {
          name: "three",
          environment: "jsdom",
          include: ["src/three/**/*.test.ts"],
        },
      },
    ],
  },
});
