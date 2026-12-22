// LiveChart (plan 3.15, batch 9).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

const ID = "components-livechart--static";

test(`${ID}: keyboard moves the readout and opens the tooltip`, async ({ page }) => {
  await openStory(page, ID, { width: 1280 });
  const group = page.getByRole("group");
  await group.focus();
  await page.keyboard.press("Home");
  const readout = page.locator(".rt-chart__readout");
  await expect(readout).toContainText("queries at");
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(readout).toContainText("Newest:");
  await expectNoAxeViolations(page, ID);
});

test(`${ID} at 390px: 24 bars`, async ({ page }) => {
  await openStory(page, ID, { width: 390 });
  await expect(page.locator(".rt-chart__slot")).toHaveCount(24);
});

test("height fill: the plot takes the row's spare height inside a GridItem", async ({ page }) => {
  await openStory(page, "components-livechart--fills-its-row", { width: 1280 });
  const box = async (part: string) => (await page.locator(`.rt-chart${part}`).boundingBox())!;
  expect((await box("")).height).toBeCloseTo(800, 0);
  // 520px and the 3px baseline, with the frame ending just under the axis.
  const plot = await box("__plot");
  expect(plot.height).toBeCloseTo(523, 0);
  const [frame, axis] = [await box("__frame"), await box("__axis")];
  expect(frame.y + frame.height - (axis.y + axis.height)).toBeCloseTo(6, 0);
});
