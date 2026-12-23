// Search in every header, the menu that stays and the list of sections (board W9, #384).
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const box = (page: Page) => page.getByRole("combobox", { name: "Search the docs" });
const results = (page: Page) => page.getByRole("option");

test("the keyboard finds a component and opens its page", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(box(page)).toBeFocused();
  await expect(results(page).first()).toBeVisible();
  await box(page).fill("switch");
  await expect(results(page).first()).toHaveText(/Switch\s*Choices/);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/docs/choices/#example");
});

test("the button opens it, and a section of the page you are on is scrolled to", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/docs/themes/");
  await page.getByRole("button", { name: "Search the docs" }).click();
  await box(page).fill("grounds");
  await results(page).filter({ hasText: /^Grounds/ }).click();
  await page.waitForURL("**/docs/themes/#grounds");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Grounds", exact: true })).toBeInViewport();
  await page.waitForTimeout(200);
  await expect(page.getByRole("heading", { name: "Grounds", exact: true })).toBeInViewport();
});

test("on a phone it is a sheet with a few suggestions, and Back closes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/");
  await page.getByRole("button", { name: "Search the docs" }).click();
  await expect(results(page)).toHaveCount(4);
  const sheet = (await page.getByRole("dialog").boundingBox())!;
  expect(sheet.width).toBe(390);
  expect(Math.round(sheet.y + sheet.height)).toBe(844);
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/\/docs\/$/);
});

test("says so when the list can't be loaded, and Enter tries again", async ({ page }) => {
  let broken = true;
  await page.route("**/search.json", (route) => (broken ? route.abort() : route.continue()));
  await page.goto("/docs/");
  await page.keyboard.press("/");
  await expect(page.getByRole("alert").filter({ hasText: "Search failed" })).toBeVisible();
  broken = false;
  await page.keyboard.press("Enter");
  await expect(results(page).first()).toBeVisible();
});

for (const theme of ["overprint", "bands", "gazette"]) {
  test(`${theme}: the open search and the docs have no axe violations`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript((t) => localStorage.setItem("site-theme", t), theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/docs/themes/");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Control+k");
    await expect(results(page).first()).toBeVisible();
    expect((await new AxeBuilder({ page }).include("[role=dialog]").analyze()).violations).toEqual([]);
  });
}

test("the menu shows the page you are on and stays while the page scrolls; the list follows the section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/docs/tool-card/");
  const here = page.getByRole("navigation", { name: "Docs", exact: true }).getByRole("link", { name: "ToolCard and Tracklist" });
  await expect(here).toBeInViewport();
  await expect(here).toHaveAttribute("aria-current", "page");

  await page.goto("/docs/themes/#grounds");
  await expect(page.getByRole("navigation", { name: "Docs", exact: true }).getByRole("link", { name: "Themes and grounds" })).toBeInViewport();
  const list = page.getByRole("navigation", { name: "On this page" });
  await expect(list.getByRole("link", { name: "Grounds" })).toHaveAttribute("aria-current", "true");
  await list.getByRole("link", { name: "Three themes" }).click();
  await expect(list.getByRole("link", { name: "Three themes" })).toHaveAttribute("aria-current", "true");
});

test("a short last section is marked too, when asked for or at the end of the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.goto("/docs/motion/");
  const list = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
  await list.last().click();
  await expect(list.last()).toHaveAttribute("aria-current", "true");
  await page.goto("/docs/colour/");
  await expect(list.first()).toHaveAttribute("aria-current", "true");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(list.last()).toHaveAttribute("aria-current", "true");
});

test("one key opens one command bar, on the page that shows another", async ({ page }) => {
  await page.goto("/docs/command-bar/");
  await page.keyboard.press("Control+k");
  await expect(page.locator(".rt-command")).toHaveCount(1);
});

test("without JavaScript the menu still reaches every page", async ({ browser }) => {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width, height: 900 } });
    await page.goto("/docs/");
    if (width === 390) await page.getByText("All docs").click();
    const links = page.getByRole("navigation", { name: "Docs", exact: true }).getByRole("link");
    expect(await links.count(), `${width}px`).toBeGreaterThan(30);
    await expect(page.getByRole("button", { name: "Search the docs" })).toBeHidden();
    await page.close();
  }
});

for (const width of [320, 390, 900, 1024, 1120, 1340, 1440, 1920]) {
  test(`the header holds the search at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/docs/themes/"]) {
      await page.goto(path);
      const bar = (await page.getByRole("banner").boundingBox())!;
      expect(bar.height, path).toBeLessThanOrEqual(width === 320 ? 120 : 80);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    }
  });
}

test("the search button's word and its key stand on its centre line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/");
  const middle = (selector: string) => page.locator(selector).evaluate((el) => (el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2);
  const button = await middle(".site-search");
  expect(Math.abs((await middle(".site-search__word")) - button)).toBeLessThan(1);
  expect(Math.abs((await middle(".site-search .rt-command__hint")) - button)).toBeLessThan(1);
});
