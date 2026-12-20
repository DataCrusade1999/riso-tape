// Select (plan 3.6, DESIGN.md 3.5 and 13.4, board B23).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

for (const id of ["components-select--states", "components-select--bands"]) {
  test(`${id}: no axe violations`, async ({ page }) => {
    await openStory(page, id, { width: 1440 });
    await expectNoAxeViolations(page, id);
  });
}

for (const [id, look] of [
  ["components-select--open-row", "row"],
  ["components-select--open-tint", "tint"],
] as const) {
  test(`${id}: keys move the ${look} highlight, Enter picks, Escape closes`, async ({ page }) => {
    await openStory(page, id, { width: 1440 });
    await expectNoAxeViolations(page, id);
    const trigger = page.getByRole("combobox", { name: "Range" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    await expect(page.locator(".rt-select__content")).toHaveAttribute("data-active", look);
    await page.keyboard.press("ArrowDown");
    const active = page.locator(".rt-select__item[data-highlighted]");
    await expect(active).toHaveText("Last 7 days");
    const bg = await active.evaluate((el) => getComputedStyle(el).backgroundColor);
    // Look B fills navy (29, 35, 64); look A takes the pink tint.
    if (look === "row") expect(bg).toBe("rgb(29, 35, 64)");
    else expect(bg).not.toBe("rgb(29, 35, 64)");
    // Open, Radix hides the rest of the page (aria-hidden, focus trapped in the list), and the
    // list is portaled outside #storybook-root, so scan the list; the closed root was scanned before opening.
    await expectNoAxeViolations(page, id, ".rt-select__content");
    await page.keyboard.press("Enter");
    await expect(list).toBeHidden();
    await expect(trigger).toHaveText(/Last 7 days/);
    // Radix hands focus back to the trigger after the list closes; an Enter sent before that is lost.
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(list).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(list).toBeHidden();
  });
}

test("phone: the native select with only the trigger styled, 48px, no layout shift", async ({ page }) => {
  await openStory(page, "components-select--states", { width: 390, height: 844 });
  const select = page.getByRole("combobox", { name: "Rest" });
  await expect(select).toHaveJSProperty("tagName", "SELECT");
  const box = await select.boundingBox();
  expect(Math.round(box?.height ?? 0)).toBeGreaterThanOrEqual(48);
  const before = await page.locator(".rt-select").first().boundingBox();
  await page.waitForTimeout(300);
  const after = await page.locator(".rt-select").first().boundingBox();
  expect(after?.height).toBe(before?.height);
});
