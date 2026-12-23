// ToolCard and Tracklist (plan 3.9, 3.10, batch 11).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

test("components-toolcard-and-tracklist--cards: the wide card is horizontal, a third is not", async ({ page }) => {
  await openStory(page, "components-toolcard-and-tracklist--cards", { width: 1440 });
  const dirs = await page.locator(".rt-tool-card").evaluateAll((els) => els.map((e) => getComputedStyle(e).flexDirection));
  expect(dirs[0]).toBe("row");
  expect(dirs[1]).toBe("column");
  await expectNoAxeViolations(page, "components-toolcard-and-tracklist--cards");
});

test("components-toolcard-and-tracklist--list: names stay on one line at 390px", async ({ page }) => {
  await openStory(page, "components-toolcard-and-tracklist--list", { width: 390 });
  const heights = await page.locator(".rt-tracklist__name").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || "1")));
  for (const h of heights) expect(h).toBeLessThan(1.5);
  await expectNoAxeViolations(page, "components-toolcard-and-tracklist--list");
});

test("components-toolcard-and-tracklist--long-names: a long name wraps inside its row", async ({ page }) => {
  for (const width of [390, 900]) {
    await openStory(page, "components-toolcard-and-tracklist--long-names", { width });
    const over = await page.locator(".rt-tracklist__name").evaluateAll((names) => names.map((n) => n.scrollWidth - n.clientWidth));
    expect(Math.max(...over)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
