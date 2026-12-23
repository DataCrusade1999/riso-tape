import { defineConfig, devices } from "@playwright/test";

// Layout and motion checks on the static export (scripts/build-site-app.mjs output, or the full
// _site). SITE_DIR names the directory to serve. No pixel comparison. For Chromium alone: --project=chromium.
const PORT = 6008;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["github"], ["../../.github/scripts/test-summary.mjs", { title: "Website in a browser" }]] : "list",
  // The editor's seal is only as good as each browser's, so its tests run in all three.
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"], testMatch: "play.spec.ts" },
    { name: "webkit", use: devices["Desktop Safari"], testMatch: "play.spec.ts" },
  ],
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `node ../storybook/playwright/serve.mjs ${process.env.SITE_DIR ?? "../../_site"} ${PORT} ../../vercel.json`,
    url: `http://127.0.0.1:${PORT}/`,
    // Never reuse: a server left running could serve another build.
    reuseExistingServer: false,
  },
});
