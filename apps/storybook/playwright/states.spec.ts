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

for (const id of ["components-counter-and-states--empty", "components-counter-and-states--error", "components-counter-and-states--offline"]) {
  test(`${id}: axe`, async ({ page }) => {
    await openStory(page, id, { width: 1280 });
    await expectNoAxeViolations(page, id);
  });
}
