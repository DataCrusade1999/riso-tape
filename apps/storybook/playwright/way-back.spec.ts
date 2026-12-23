import { expect, test } from "@playwright/test";

const STORY = "/?path=/docs/components-panel--docs";
const back = { name: "← Back to riso-tape" };

test("the sidebar leads back to the site, in the same tab", async ({ page }) => {
  await page.goto(STORY, { waitUntil: "domcontentloaded" });
  const link = page.getByRole("link", back);
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "/");
  await expect(link).toHaveAttribute("target", "_self");
});

test("so does the menu on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(STORY, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /navigation menu/i }).click();
  await expect(page.getByRole("link", back)).toBeVisible();
});

test("it opens in the theme that the site's link asks for, and leads back to that theme's page (#426)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("site-theme", "bands"));
  await page.goto("/?globals=theme:bands-dark", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", back)).toHaveAttribute("href", "/bands/");
  const root = page.frameLocator("#storybook-preview-iframe").locator("html");
  await expect(root).toHaveAttribute("data-theme", "bands");
  await expect(root).toHaveAttribute("data-scheme", "dark");
});
