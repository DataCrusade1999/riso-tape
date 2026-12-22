// Counter and the states (plan 3.17, 3.20, batch 7).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

test("components-counter-and-states--counters: digits roll without layout shift", async ({ page }) => {
  await openStory(page, "components-counter-and-states--counters", { width: 1280 });
  const value = page.locator(".rt-counter__number").first();
  const delta = page.getByText("+7 a second");
  const before = await delta.boundingBox();
  const width = (await value.boundingBox())?.width;
  await page.waitForTimeout(2200);
  expect((await delta.boundingBox())?.x).toBe(before?.x);
  expect((await value.boundingBox())?.width).toBe(width);
});

test("components-counter-and-states--counters: a formatted value keeps its spaces", async ({ page }) => {
  await openStory(page, "components-counter-and-states--counters", { width: 1280 });
  const widths = await page
    .locator(".rt-counter", { hasText: "Jobs done" })
    .locator(".rt-counter__digits > span")
    .evaluateAll((els) => els.filter((el) => el.textContent === " ").map((el) => el.getBoundingClientRect().width));
  expect(widths).toHaveLength(2);
  for (const width of widths) expect(width).toBeGreaterThan(3);
  // The digit strips still wrap into a column of ten, which the roll moves through.
  const strip = await page.locator(".rt-counter__strip").first().evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  expect(Math.round(strip)).toBe(10);
});

for (const id of ["components-counter-and-states--empty", "components-counter-and-states--error", "components-counter-and-states--offline"]) {
  test(`${id}: axe`, async ({ page }) => {
    await openStory(page, id, { width: 1280 });
    await expectNoAxeViolations(page, id);
  });
}
