// The 2D cassette (plan 3.22, batch 11).
import { expect, test } from "@playwright/test";
import { openStory } from "./helpers";

test("components-cassette--scales: the 520:330 ratio at every width", async ({ page }) => {
  await openStory(page, "components-cassette--scales", { width: 1280 });
  const boxes = await page.locator(".rt-cassette").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  expect(boxes).toHaveLength(4);
  for (const b of boxes) expect(Math.abs(b.width / b.height - 520 / 330)).toBeLessThan(0.01);
});

test("components-cassette--scales: the ghost goes by the cassette's own width, not the viewport (#235)", async ({ page }) => {
  // A wide viewport: only the 260 and 400px cassettes render the name under 40px.
  await openStory(page, "components-cassette--scales", { width: 1280 });
  const shown = await page.locator(".rt-cassette__ghost").evaluateAll((els) => els.map((e) => getComputedStyle(e).display !== "none"));
  expect(shown).toEqual([false, false, true, true]);
});

test("components-cassette--idle: reels stop under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStory(page, "components-cassette--idle", { width: 1280 });
  const names = await page.locator(".rt-cassette__reel").evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName));
  expect(names).toEqual(["none", "none"]);
});
