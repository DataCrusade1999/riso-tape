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
