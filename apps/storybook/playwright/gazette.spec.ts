// Every component under Gazette (#265, DESIGN.md 14): each story opened with the Theme toolbar on
// Gazette, checked with axe (colour contrast on) at 1440px, for sideways scroll at 390px, and swept
// for Overprint inks that do not follow the Gazette roles. Then one check per rule 14.1 changes.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, openStory } from "./helpers";
import { paintedInks, rgb, storiesExcept } from "./theme-sweep";

const GAZETTE = "theme:gazette";

// Stories that pin their own theme (Bands, or Overprint for the call to action, whose stories pin
// Bands at meta level), the site's 2D Cassette (an object, not part of the kit, board G5) and the
// Foundations pages, which draw the Overprint primitives on purpose. The night options pin a dark
// theme on each sample.
const SKIP = [
  /--bands/,
  /--(gazette-)?dark/,
  /--sticker$/,
  /^examples-bands-showcase--/,
  /^components-calltoaction--(?!gazette)/,
  /^components-cassette--(?!gazette)/,
  /^foundations-/,
  /^tokens-night-options--(overprint|bands)/,
  /^components-title--overprint-section$/,
];

const STORIES = storiesExcept(SKIP);

// Overprint inks that never appear under Gazette, and pink, which appears only on its allow-list.
const BANNED: Record<string, string> = {
  [rgb("#0078bf")]: "Overprint blue",
  [rgb("#1d2340")]: "Overprint navy",
  [rgb("#00558a")]: "Overprint deep blue",
  [rgb("#5a6075")]: "Overprint dim",
  [rgb("#ff8fcc")]: "Overprint pink tint",
  [rgb("#f1f2ee")]: "Overprint paper",
  [rgb("#e6e8e2")]: "Overprint sunk paper",
};
const PINK = rgb("#ff48b0");
const strayInks = (page: Page) => paintedInks(page, BANNED, PINK);

const CARBON = `rgb(${rgb("#1f1d1a")})`;
const RAISED = `rgb(${rgb("#f7f5ef")})`;
const PRESS_BLUE = rgb("#1e4e8c");

test("the Gazette sweep found the stories", () => {
  expect(STORIES.length).toBeGreaterThan(40);
});

for (const id of STORIES) {
  test(`${id} under Gazette at 1440px: axe, and no Overprint inks`, async ({ page }) => {
    await openStory(page, id, { width: 1440, globals: GAZETTE });
    await expect(page.locator("html"), `story "${id}"`).toHaveAttribute("data-theme", "gazette");
    await expectNoAxeViolations(page, id);
    expect(await strayInks(page), `story "${id}" under Gazette paints Overprint inks`).toEqual([]);
  });

  // Phones get their own forms (stacked records, the bottom bar, sheets), so they are swept too.
  test(`${id} under Gazette at 390px: axe, no Overprint inks, no sideways scroll`, async ({ page }) => {
    await openStory(page, id, { width: 390, globals: GAZETTE });
    await expectNoHorizontalScroll(page, id);
    await expectNoAxeViolations(page, id);
    expect(await strayInks(page), `story "${id}" under Gazette paints Overprint inks at 390px`).toEqual([]);
  });
}

const style = (page: Page, selector: string, prop: string, pseudo = "") =>
  page.locator(selector).first().evaluate((el, [p, ps]) => getComputedStyle(el, ps || null).getPropertyValue(p), [prop, pseudo]);

test.describe("Gazette rules (DESIGN.md 14.1, board G5)", () => {
  test("primary is carbon with the press-blue shadow; secondary raised with a carbon one", async ({ page }) => {
    await openStory(page, "components-button--gazette", { width: 1440 });
    const primary = '[data-testid="variant-primary"]';
    expect(await style(page, primary, "background-color")).toBe(CARBON);
    expect(await style(page, primary, "color")).toBe(RAISED);
    expect(await style(page, primary, "box-shadow")).toContain(PRESS_BLUE);
    const secondary = '[data-testid="variant-secondary"]';
    expect(await style(page, secondary, "background-color")).toBe(RAISED);
    expect(await style(page, secondary, "border-top-color")).toBe(CARBON);
    expect(await style(page, secondary, "box-shadow")).toContain(rgb("#1f1d1a"));
  });

  test("destructive is the red fill with a carbon word and a triangle", async ({ page }) => {
    await openStory(page, "components-button--gazette", { width: 1440 });
    const danger = '[data-testid="variant-danger"]';
    expect(await style(page, danger, "background-color")).toBe(`rgb(${rgb("#f56a76")})`);
    expect(await style(page, danger, "color")).toBe(CARBON);
    expect(await style(page, danger, "clip-path", "::before")).toContain("polygon");
    expect(await style(page, danger, "background-color", "::before")).toBe(CARBON);
  });

  test("focus is a press-blue ring", async ({ page }) => {
    await openStory(page, "components-button--gazette", { width: 1440 });
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const cs = getComputedStyle(document.activeElement as Element);
      return `${cs.outlineStyle} ${cs.outlineColor}`;
    });
    expect(ring).toBe(`solid rgb(${PRESS_BLUE})`);
  });

  test("a selected filter fills carbon and shows its tick", async ({ page }) => {
    await openStory(page, "components-statusbadge--gazette", { width: 1440 });
    expect(await style(page, '[data-testid="filter-on"]', "background-color")).toBe(CARBON);
    await expect(page.getByTestId("filter-on").locator(".rt-chip__check")).toBeVisible();
    await expect(page.getByTestId("filter-off").locator(".rt-chip__check")).toBeHidden();
  });

  test("the live dot stays pink, beside its word", async ({ page }) => {
    await openStory(page, "components-statusbadge--gazette", { width: 1440 });
    await expect(page.getByTestId("badge-live")).toHaveText("Live");
    expect(await style(page, '[data-testid="badge-live"] .rt-glyph-dot', "fill")).toBe(`rgb(${PINK})`);
  });

  test("a panel is flat in a 2px carbon frame", async ({ page }) => {
    await openStory(page, "components-panel--gazette", { width: 1440 });
    const panel = '[data-testid="panel-theme"]';
    expect(await style(page, panel, "box-shadow")).toBe("none");
    expect(await style(page, panel, "border-top-width")).toBe("2px");
    expect(await style(page, panel, "border-top-color")).toBe(CARBON);
  });

  test("chart bars are press blue in a flat carbon frame", async ({ page }) => {
    await openStory(page, "components-livechart--static", { width: 1440, globals: GAZETTE });
    expect(await style(page, ".rt-chart__bar", "background-color")).toBe(`rgb(${PRESS_BLUE})`);
    expect(await style(page, ".rt-chart__frame", "border-top-color")).toBe(CARBON);
    expect(await style(page, ".rt-chart__frame", "box-shadow")).toBe("none");
  });

  test("toasts cast carbon or press-blue shadows, never pink", async ({ page }) => {
    await openStory(page, "components-toast--default", { width: 1440, globals: GAZETTE });
    await expect(page.locator('.rt-toast[data-kind="done"]')).toBeVisible();
    expect(await style(page, '.rt-toast[data-kind="done"]', "box-shadow")).toContain(PRESS_BLUE);
    expect(await style(page, '.rt-toast[data-kind="working"]', "box-shadow")).toContain(rgb("#1f1d1a"));
  });

  test("inside a panel, links, text and the frame take the Gazette inks", async ({ page }) => {
    await openStory(page, "components-panel--gazette", { width: 1440 });
    const link = '[data-testid="panel-theme"] .rt-link';
    expect(await style(page, link, "color")).toBe(`rgb(${PRESS_BLUE})`);
    expect(await style(page, '[data-testid="panel-theme"] .rt-heartbeat', "color")).toBe(CARBON);
  });

  test("an open Select list floats on the carbon shadow, with no Overprint inks", async ({ page }) => {
    await openStory(page, "components-select--open-row", { width: 1440, globals: GAZETTE });
    await page.getByRole("combobox", { name: "Range" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    expect(await style(page, ".rt-select__content", "box-shadow")).toContain(rgb("#1f1d1a"));
    expect(await strayInks(page), "open Select under Gazette").toEqual([]);
  });

  test("a focused field has the press-blue ring and no blue shadow", async ({ page }) => {
    await openStory(page, "components-textfield--states", { width: 1440, globals: GAZETTE });
    const input = page.locator(".rt-field__input:not(:disabled)").first();
    await input.focus();
    expect(await input.evaluate((el) => getComputedStyle(el).outlineColor)).toBe(`rgb(${PRESS_BLUE})`);
    expect(await input.evaluate((el) => getComputedStyle(el).boxShadow)).toBe("none");
    expect(await strayInks(page), "focused field under Gazette").toEqual([]);
  });

  test("tables are framed in 2px carbon, with 2px dotted graphite rows under a 3px carbon head rule", async ({ page }) => {
    await openStory(page, "components-datatable--default", { width: 1440, globals: GAZETTE });
    expect(await style(page, ".rt-table", "border-top-width")).toBe("2px");
    expect(await style(page, ".rt-table", "border-left-color")).toBe(CARBON);
    expect(await style(page, ".rt-table__th", "border-bottom-width")).toBe("3px");
    expect(await style(page, ".rt-table__th", "border-bottom-color")).toBe(CARBON);
    expect(await style(page, ".rt-table tbody tr", "border-bottom-style")).toBe("dotted");
    expect(await style(page, ".rt-table tbody tr", "border-bottom-color")).toBe(`rgb(${rgb("#4a463f")})`);
  });
});
