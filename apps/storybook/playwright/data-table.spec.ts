// DataTable (plan 3.14, batch 9).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

const ID = "components-datatable--default";

test(`${ID}: sorting changes aria-sort and the row order`, async ({ page }) => {
  await openStory(page, ID, { width: 1280 });
  const table = page.getByRole("table", { name: "Loops" });
  await expect(table.getByRole("rowheader").first()).toHaveText("loop-prod");
  await table.getByRole("button", { name: /Runs/ }).click();
  await expect(table.getByRole("columnheader", { name: /Runs/ })).toHaveAttribute("aria-sort", "ascending");
  await expect(table.getByRole("rowheader").first()).toHaveText("Selected loop-nightly");
  await expectNoAxeViolations(page, ID);
});

test(`${ID} at 390px: stacked records, the table hidden`, async ({ page }) => {
  await openStory(page, ID, { width: 390 });
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.locator(".rt-data-table__record")).toHaveCount(4);
  await expectNoAxeViolations(page, ID);
});

test("stacked records can be sorted at 390px, and the control goes with them at 1280px (board B28)", async ({ page }) => {
  await openStory(page, ID, { width: 390 });
  const first = page.locator(".rt-data-table__record").first();
  await expect(first).toContainText("loop-prod");
  await page.getByLabel("Sort by").selectOption({ label: "Runs, lowest first" });
  await expect(first).toContainText("loop-nightly");
  await openStory(page, ID, { width: 1280 });
  await expect(page.getByLabel("Sort by")).toBeHidden();
});

for (const id of ["components-datatable--phone-sort-split", "components-datatable--phone-sort-chips"]) {
  test(`${id} at 390px: turns the order round with one press`, async ({ page }) => {
    await openStory(page, id, { width: 390 });
    await expectNoAxeViolations(page, id);
    const button = page.getByRole("button", { name: /highest first/i });
    // A chip is 30px of ink over a 44px target: press the target's edge, not the middle.
    const box = (await button.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 + 20);
    await expect(page.locator(".rt-data-table__record").first()).toContainText("loop-nightly");
    await expect(page.getByRole("button", { name: /lowest first/i })).toBeFocused();
  });
}
