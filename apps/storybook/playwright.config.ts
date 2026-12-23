import { defineConfig, devices } from "@playwright/test";

// Bare-story checks on the static Storybook build (docs/plans/react-components.md section 5):
// layout, computed style, real contrast and media features that jsdom cannot evaluate.
// Chromium only, no pixel comparison. Build first: npm run build -w apps/storybook.
const PORT = 6007;

export default defineConfig({
  testDir: "playwright",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["github"], ["../../.github/scripts/test-summary.mjs", { title: "Components in a browser" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${PORT}`,
  },
  webServer: {
    command: `node playwright/serve.mjs storybook-static ${PORT}`,
    url: `http://127.0.0.1:${PORT}/iframe.html`,
    // Never reuse: a server left running could serve another checkout or an older build.
    reuseExistingServer: false,
  },
});
