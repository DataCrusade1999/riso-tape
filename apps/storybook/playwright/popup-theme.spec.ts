// Parts that open over the page, from a section with a theme of its own (docs/tokens.md, "A theme on
// one section"): a select list and a tooltip match the section; a dialog keeps the page's theme.
import { expect, type Page, test } from "@playwright/test";
import { openStory } from "./helpers";

const surface = (page: Page, selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor);
const asSection = (page: Page) => page.locator("#storybook-root").evaluate((el) => el.setAttribute("data-theme", "dark"));

test("a select list in a dark section of a light page is dark", async ({ page }) => {
  await openStory(page, "components-select--playground", { width: 1440 });
  const open = async () => {
    await page.getByRole("combobox").click();
    await expect(page.getByRole("listbox")).toBeVisible();
    const colour = await surface(page, ".rt-select__content");
    await page.keyboard.press("Escape");
    return colour;
  };
  const light = await open();
  await asSection(page);
  const section = await open();
  expect(section).not.toBe(light);
  await openStory(page, "components-select--playground", { width: 1440, globals: "theme:dark" });
  expect(section).toBe(await open());
});

test("a dialog opened from a dark section keeps the page's theme", async ({ page }) => {
  await openStory(page, "components-dialog--default", { width: 1440 });
  await asSection(page);
  await page.locator("#storybook-root button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.locator(".rt-dialog").getAttribute("data-theme")).toBeNull();
});
