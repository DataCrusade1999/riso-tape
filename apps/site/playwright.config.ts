import { defineConfig, devices } from "@playwright/test";

// Layout and motion checks on the static export (scripts/build-site-app.mjs output, or the full
// _site). SITE_DIR names the directory to serve. Chromium only, no pixel comparison.
const PORT = 6008;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `node ../storybook/playwright/serve.mjs ${process.env.SITE_DIR ?? "../../_site"} ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    // Never reuse: a server left running could serve another build.
    reuseExistingServer: false,
  },
});
