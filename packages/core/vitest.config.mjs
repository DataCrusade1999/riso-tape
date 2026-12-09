import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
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
        test: {
          name: "react",
          environment: "jsdom",
          include: ["src/react/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
