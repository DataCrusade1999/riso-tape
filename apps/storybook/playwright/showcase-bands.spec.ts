// Bands showcase scenes S4 to S6 (#202): axe, and no sideways scroll at the check widths.
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

const STORIES = ["examples-bands-showcase--launch-day", "examples-bands-showcase--first-run-joy", "examples-bands-showcase--big-moments"];

for (const id of STORIES) {
  test(`${id}: axe with colour contrast on`, async ({ page }) => {
    await openStory(page, id, { width: 1440 });
    await expectNoAxeViolations(page, id);
  });

  for (const width of [390, 1120, 1440, 1920]) {
    test(`${id} at ${width}px: no sideways scroll`, async ({ page }) => {
      await openStory(page, id, { width });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `story "${id}" scrolls sideways at ${width}px`).toBeLessThanOrEqual(0);
    });
  }
}
