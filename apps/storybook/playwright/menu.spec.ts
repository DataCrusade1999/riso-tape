// Menu (board B35): what only a real browser lays out, paints and focuses.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, openStory } from "./helpers";

const SCREEN = 390;
const lists = (page: Page) => page.locator(".rt-menu__list");
const button = (page: Page, name: string) => page.locator("summary", { hasText: name });

for (const globals of ["theme:overprint", "theme:dark", "theme:bands", "theme:bands-dark", "theme:gazette", "theme:gazette-dark"])
  for (const id of ["components-menu--overprint", "components-menu--looks"])
    test(`${id}, ${globals}: open, with axe`, async ({ page }) => {
      await openStory(page, id, { width: 1440, globals });
      await expect(lists(page).first()).toBeVisible();
      await expectNoAxeViolations(page, id);
      await page.screenshot({ path: `test-results/screens/${id}-${globals.replace(":", "-")}.png` });
    });

test("rows are a finger tall, and the current one is filled with a tick", async ({ page }) => {
  await openStory(page, "components-menu--overprint", { width: 1440 });
  // The story's grid is taller than the button, and must not push the list away from it.
  const [foot, top] = [(await button(page, "Docs").boundingBox())!, (await lists(page).first().boundingBox())!];
  expect(top.y - foot.y - foot.height).toBeCloseTo(8, 0);
  for (const row of await page.locator(".rt-menu__item").all()) expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await expect(page.locator(".rt-menu__tick:visible")).toHaveCount(2);
  const sort = page.getByRole("radiogroup", { name: "Sort by" });
  await sort.getByText("By name").click();
  await expect(sort.getByRole("radio", { name: "By name" })).toBeChecked();
  await expect(sort.locator("label", { hasText: "By name" }).locator(".rt-menu__tick")).toBeVisible();
  await expect(sort.locator(".rt-menu__tick:visible")).toHaveCount(1);
});

test("the keyboard opens it, moves through it and closes it", async ({ page }) => {
  await openStory(page, "components-menu--ends", { width: 1440 });
  const [sort, more] = [lists(page).nth(0), lists(page).nth(1)];
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(sort).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Oldest first" })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(sort).toBeHidden();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Copy link" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more).toBeHidden();
  await expect(button(page, "More")).toBeFocused();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(more).toBeHidden();
  await expect(button(page, "More")).toBeFocused();
});

test("on a phone each list stays on the screen", async ({ page }) => {
  await openStory(page, "components-menu--ends", { width: SCREEN });
  for (const [i, name] of ["Sort", "More"].entries()) {
    await button(page, name).click();
    const box = (await lists(page).nth(i).boundingBox())!;
    expect(box.x, name).toBeGreaterThanOrEqual(15);
    expect(box.x + box.width, name).toBeLessThanOrEqual(SCREEN - 15);
    await expectNoHorizontalScroll(page, name);
  }
});

test("the sheet covers the foot of a phone's screen, and a press above it closes it", async ({ page }) => {
  await openStory(page, "components-menu--sheet", { width: SCREEN });
  const sheet = lists(page);
  const box = (await sheet.boundingBox())!;
  expect([box.x, box.width, Math.round(box.y + box.height)]).toEqual([0, SCREEN, 900]);
  await expectNoAxeViolations(page, "components-menu--sheet");
  await page.screenshot({ path: "test-results/screens/components-menu--sheet.png" });
  await page.mouse.click(SCREEN / 2, 300);
  await expect(sheet).toBeHidden();
  await button(page, "More").click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
  await expect(button(page, "More")).toBeFocused();
  await openStory(page, "components-menu--sheet", { width: 1440 });
  await expect(page.getByRole("button", { name: "Close" })).toBeHidden();
  expect((await sheet.boundingBox())!.width).toBeLessThanOrEqual(320);
});
