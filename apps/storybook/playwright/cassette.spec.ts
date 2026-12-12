// The 2D cassette (plan 3.22, batch 11).
import { expect, test } from "@playwright/test";
import { openStory } from "./helpers";

test("components-cassette--scales: the 520:330 ratio at every width", async ({ page }) => {
  await openStory(page, "components-cassette--scales", { width: 1280 });
  const boxes = await page.locator(".rt-cassette").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  expect(boxes).toHaveLength(4);
  for (const b of boxes) expect(Math.abs(b.width / b.height - 520 / 330)).toBeLessThan(0.01);
});

test("components-cassette--idle: reels stop under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStory(page, "components-cassette--idle", { width: 1280 });
  const names = await page.locator(".rt-cassette__reel").evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName));
  expect(names).toEqual(["none", "none"]);
});
