// Dialog and ConfirmDialog (plan 3.12, batch 8).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

test("components-dialog--confirm: focus on Cancel, returns to the trigger on Esc", async ({ page }) => {
  await openStory(page, "components-dialog--confirm", { width: 1280 });
  const trigger = page.getByRole("button", { name: "Delete 3 loops" });
  await trigger.click();
  await expect(page.getByRole("alertdialog", { name: "Delete 3 loops?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expectNoAxeViolations(page, "components-dialog--confirm");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

for (const width of [1280, 390]) {
  test(`components-dialog--typed-confirm at ${width}px: DOM order matches the visual order`, async ({ page }) => {
    await openStory(page, "components-dialog--typed-confirm", { width });
    await page.getByRole("button", { name: "Delete loop-prod" }).click();
    const buttons = page.getByRole("alertdialog").locator(".rt-dialog__footer button");
    const boxes = await buttons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
    expect(boxes).toHaveLength(2);
    // DOM order follows reading order: left to right on desktop, top to bottom on phones.
    if (width > 600) expect(boxes[0].left).toBeLessThan(boxes[1].left);
    else expect(boxes[0].top).toBeLessThan(boxes[1].top);
  });
}

test("components-dialog--open at 390px: a bottom sheet", async ({ page }) => {
  await openStory(page, "components-dialog--open", { width: 390 });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(400); // the 240ms sheet slide
  const box = await dialog.boundingBox();
  const vh = page.viewportSize()?.height ?? 0;
  expect(box?.width).toBe(390);
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(vh);
});
