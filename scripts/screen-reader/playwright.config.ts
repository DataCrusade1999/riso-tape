import { devices } from "@playwright/test";
import { withGuidepup } from "@guidepup/playwright";

// Real screen readers on the built Storybook (docs/accessibility.md, "Manual pass"): NVDA on Windows,
// VoiceOver on macOS. Run by .github/workflows/screen-reader.yml; it takes over the machine it runs on.
const PORT = 6010;

export default withGuidepup({
  testDir: ".",
  timeout: 120_000,
  forbidOnly: true,
  // Starting the reader or giving the browser the focus fails now and then on a shared runner.
  retries: 2,
  reporter: [["list"], ["github"]],
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  projects: process.platform === "darwin" ? [{ name: "voiceover-webkit", use: devices["Desktop Safari"] }] : [{ name: "nvda-chromium", use: devices["Desktop Chrome"] }, { name: "nvda-firefox", use: devices["Desktop Firefox"] }],
  webServer: {
    command: `node ../../apps/storybook/playwright/serve.mjs ../../apps/storybook/storybook-static ${PORT}`,
    url: `http://127.0.0.1:${PORT}/iframe.html`,
    reuseExistingServer: false,
  },
});
