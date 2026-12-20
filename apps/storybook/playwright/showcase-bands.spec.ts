// Bands showcase scenes S4 to S6 (#202): axe, and no sideways scroll at the check widths.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

/** S6 raises two toasts on load; let their entrance slide and fade end before measuring. */
async function settleToasts(page: Page) {
  await page.locator(".rt-toast").evaluateAll((els) =>
    Promise.all(
      els
        .flatMap((el) => el.getAnimations())
        .filter((a) => (a as CSSAnimation).animationName === "rt-toast-in")
        .map((a) =>
          a.finished.then(
            () => {},
            () => {},
          ),
        ),
    ),
  );
}

const STORIES = ["examples-bands-showcase--launch-day", "examples-bands-showcase--first-run-joy", "examples-bands-showcase--big-moments"];

for (const id of STORIES) {
  test(`${id}: axe with colour contrast on`, async ({ page }) => {
    await openStory(page, id, { width: 1440 });
    await settleToasts(page);
    await expectNoAxeViolations(page, id);
  });

  for (const width of [390, 1120, 1440, 1920]) {
    test(`${id} at ${width}px: no sideways scroll`, async ({ page }) => {
      await openStory(page, id, { width });
      await settleToasts(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `story "${id}" scrolls sideways at ${width}px`).toBeLessThanOrEqual(0);
    });
  }
}

test("S6 shows the Done and error toasts with Retry", async ({ page }) => {
  await openStory(page, "examples-bands-showcase--big-moments", { width: 1440 });
  await expect(page.locator(".rt-toast")).toHaveCount(2);
  await expect(page.locator('.rt-toast[data-kind="done"]')).toContainText("Saved");
  await expect(page.locator('.rt-toast[data-kind="error"]')).toContainText("Upload failed");
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});
