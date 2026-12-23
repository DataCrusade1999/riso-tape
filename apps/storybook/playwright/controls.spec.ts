// Checkbox, RadioGroup and Switch (plan 3.5, DESIGN.md 3.5 and 13.4, board B23).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory, reduceMotion } from "./helpers";

for (const id of [
  "components-form-controls--checkboxes",
  "components-form-controls--switches",
  "components-form-controls--bands-switches",
  "components-form-controls--bands-checkboxes",
]) {
  test(`${id}: no axe violations`, async ({ page }) => {
    await openStory(page, id, { width: 1440 });
    await expectNoAxeViolations(page, id);
  });
}

test("rows are at least 44px on desktop and 48px on a phone", async ({ page }) => {
  for (const [width, min] of [
    [1440, 44],
    [390, 48],
  ] as const) {
    await openStory(page, "components-form-controls--checkboxes", { width, height: 844 });
    const rows = page.locator(".rt-control__row");
    for (const box of await rows.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
      expect(box).toBeGreaterThanOrEqual(min);
    }
  }
});

test("radio: arrow keys move and pick, skipping the disabled option", async ({ page }) => {
  await openStory(page, "components-form-controls--checkboxes", { width: 1440 });
  const group = page.getByTestId("radios");
  // Radix moves focus on a timer and picks the option only while the arrow key is still down, so
  // hold each key until the next option is checked (a real key press lasts that long; press() does not).
  const arrowDown = async (name: string) => {
    await page.keyboard.down("ArrowDown");
    await expect(group.getByRole("radio", { name })).toBeFocused();
    await page.keyboard.up("ArrowDown");
    await expect(group.getByRole("radio", { name })).toBeChecked();
  };
  await group.getByRole("radio", { name: "Last hour" }).focus();
  await arrowDown("Today");
  await arrowDown("Last 7 days");
  await arrowDown("Last hour");
});

test("switch C: 56 by 28, the word beside it, the knob slides to the right when on", async ({ page }) => {
  await openStory(page, "components-form-controls--switches", { width: 1440 });
  const col = page.getByTestId("switches-square");
  const on = col.getByRole("switch", { name: "On", exact: true });
  const box = await on.boundingBox();
  expect(Math.round(box?.width ?? 0)).toBe(56);
  expect(Math.round(box?.height ?? 0)).toBe(28);
  const off = col.getByRole("switch", { name: "Off", exact: true });
  await expect(off.locator("xpath=following-sibling::*[1]")).toHaveText("Off");
  await off.click();
  await expect(off).toHaveAttribute("aria-checked", "true");
  await expect(off.locator("xpath=following-sibling::*[1]")).toHaveText("On");
  await page.waitForTimeout(300);
  const knob = await off.locator(".rt-switch__thumb").boundingBox();
  const track = await off.boundingBox();
  expect(Math.round((track?.x ?? 0) + (track?.width ?? 0) - ((knob?.x ?? 0) + (knob?.width ?? 0)))).toBe(5);
});

test("Bands switch C: the gold knob tilts when on", async ({ page }) => {
  await openStory(page, "components-form-controls--bands-switches", { width: 1440 });
  const on = page.getByTestId("switches-square").getByRole("switch", { name: "On", exact: true });
  const transform = await on.locator(".rt-switch__thumb").evaluate((el) => getComputedStyle(el).transform);
  // rotate(-8deg) leaves a non-zero b term in the matrix.
  expect(transform).toMatch(/^matrix\(0\.99\d*, -0\.13\d*/);
});

test("async switch: busy while pending, flips on success, stays put on failure", async ({ page }) => {
  await openStory(page, "components-form-controls--async-switch", { width: 1440 });
  const sw = page.getByTestId("async");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-busy", "true");
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await expect(sw).toHaveAttribute("aria-checked", "true", { timeout: 5000 });
  await expect(sw).not.toHaveAttribute("aria-busy", "true");

  await page.getByText("Make the next save fail").click();
  await sw.click();
  await expect(page.getByRole("status")).toHaveText("Couldn't save the setting. Try again.", { timeout: 5000 });
  await expect(sw).toHaveAttribute("aria-checked", "true");
});

test("reduced motion: the knob jumps, no transition", async ({ page }) => {
  await reduceMotion(page);
  await openStory(page, "components-form-controls--switches", { width: 1440 });
  const thumb = page.getByTestId("switches-square").locator(".rt-switch__thumb").first();
  expect(await thumb.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
});

// The segments are buttons with no border of their own, which once hid the line between them.
test("a line stands between the segments of a segmented control", async ({ page }) => {
  await openStory(page, "components-form-controls--segmented-controls", { width: 1440 });
  const lines = await page.locator(".rt-segmented__row").first().locator("> *").evaluateAll((els) => els.map((el) => Number.parseFloat(getComputedStyle(el).borderInlineStartWidth)));
  expect(lines).toEqual([0, 3, 3]);
});
