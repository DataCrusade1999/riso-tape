import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.{mjs,js}"],
    globalSetup: ["test/global-setup.mjs"],
  },
});
