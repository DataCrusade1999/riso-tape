// Feedback primitives (plan 3.18, 3.19, batch 7).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

test("components-feedback--tip: the tooltip opens on focus and closes on Esc", async ({ page }) => {
  await openStory(page, "components-feedback--tip", { width: 1280 });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tooltip")).toHaveText("Last report at 14:02");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("components-feedback--progress: bars and axe", async ({ page }) => {
  await openStory(page, "components-feedback--progress", { width: 1280 });
  await expect(page.getByRole("progressbar")).toHaveCount(4);
  await expectNoAxeViolations(page, "components-feedback--progress");
});

test("components-feedback--region: no layout shift when the content lands", async ({ page }) => {
  await openStory(page, "components-feedback--region", { width: 1280 });
  const button = page.getByRole("button", { name: "Finish loading" });
  const before = await button.boundingBox();
  // Enter, not a click: a pointer left over the button runs its hover lift while the box is read.
  await button.press("Enter");
  const after = await page.getByRole("button", { name: "Load again" }).boundingBox();
  expect(after?.y).toBe(before?.y);
});
