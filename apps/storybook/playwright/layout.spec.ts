// Layout primitives on the built Storybook (plan 3.1 and batch 1 acceptance): real column
// counts, margins, the ceiling and the fill rule at the DESIGN.md 2.10 widths.
import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, openStory } from "./helpers";

const HOME = "layout-compositions--home";
const DASHBOARD = "layout-compositions--tool-dashboard";
const BLOG_INDEX = "layout-compositions--blog-index";
const FORMS = "layout-compositions--forms";
const ALL = [
  HOME,
  DASHBOARD,
  BLOG_INDEX,
  "layout-compositions--blog-post",
  "layout-compositions--resume",
  FORMS,
  "layout-compositions--named-spans",
];

/** Items in the first row of a list: those sharing the first item's top edge. */
const firstRowCount = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((list) => {
    const tops = Array.from(list.children).map((c) => Math.round(c.getBoundingClientRect().top));
    return tops.filter((t) => t === tops[0]).length;
  });

const css = (page: Page, selector: string, prop: string) =>
  page.locator(selector).first().evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

// Tool rows (400px track): the DESIGN.md 2.10 home page, computed from the margin and gap rules.
const TOOL_COLUMNS: [number, number][] = [
  [900, 2], [1120, 2], [1280, 2], [1440, 3], [1680, 3], [1920, 4], [2328, 5],
];
for (const [width, columns] of TOOL_COLUMNS) {
  test(`${HOME}: tools list has ${columns} columns at ${width}px`, async ({ page }) => {
    await openStory(page, HOME, { width });
    expect(await firstRowCount(page, "tools"), `story "${HOME}" tool columns at ${width}px`).toBe(columns);
  });
}

// Blog cards (340px track): the blog index row of 2.10.
const CARD_COLUMNS: [number, number][] = [[900, 2], [1120, 2], [1280, 3], [1440, 3], [1680, 4], [1920, 4]];
for (const [width, columns] of CARD_COLUMNS) {
  test(`${BLOG_INDEX}: cards have ${columns} columns at ${width}px`, async ({ page }) => {
    await openStory(page, BLOG_INDEX, { width });
    expect(await firstRowCount(page, "posts"), `story "${BLOG_INDEX}" card columns at ${width}px`).toBe(columns);
  });
}

test(`${HOME}: the incomplete last row stretches to the end of the list`, async ({ page }) => {
  // 12 tools in 5 columns at 2328px: the last row holds 2, which must grow to fill it.
  await openStory(page, HOME, { width: 2328 });
  const { listRight, lastRight, firstWidth, lastWidth } = await page.getByTestId("tools").evaluate((list) => ({
    listRight: Math.round(list.getBoundingClientRect().right),
    lastRight: Math.round(list.lastElementChild!.getBoundingClientRect().right),
    firstWidth: list.firstElementChild!.getBoundingClientRect().width,
    lastWidth: list.lastElementChild!.getBoundingClientRect().width,
  }));
  expect(lastRight, `story "${HOME}" last tool row ends short of the list`).toBe(listRight);
  expect(lastWidth, `story "${HOME}" last row did not stretch`).toBeGreaterThan(firstWidth * 2);
});

for (const width of [390, 600]) {
  test(`${HOME}: 16px page margin and one column at ${width}px`, async ({ page }) => {
    await openStory(page, HOME, { width });
    expect(await css(page, ".rt-page", "padding-left"), `story "${HOME}" margin at ${width}px`).toBe("16px");
    const tracks = (await css(page, ".rt-grid", "grid-template-columns")).trim().split(/\s+/);
    expect(tracks, `story "${HOME}" grid tracks at ${width}px`).toHaveLength(1);
    await expectNoHorizontalScroll(page, HOME);
  });
}

test(`${HOME}: the margin follows clamp(16px, 3.5vw, 64px)`, async ({ page }) => {
  for (const [width, margin] of [[900, 31.5], [1440, 50.4], [1920, 64]] as const) {
    await openStory(page, HOME, { width });
    const value = parseFloat(await css(page, ".rt-page", "padding-left"));
    expect(value, `story "${HOME}" margin at ${width}px`).toBeCloseTo(margin, 0);
  }
});

test(`${HOME}: 12 grid columns from 900px`, async ({ page }) => {
  await openStory(page, HOME, { width: 900 });
  const tracks = (await css(page, ".rt-grid", "grid-template-columns")).trim().split(/\s+/);
  expect(tracks, `story "${HOME}" grid tracks at 900px`).toHaveLength(12);
});

test(`${HOME}: the 2200px ceiling binds at 2328px and the ground keeps going`, async ({ page }) => {
  for (const width of [2328, 2800]) {
    await openStory(page, HOME, { width });
    const box = await page.locator(".rt-page__box").first().evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.round(box), `story "${HOME}" content box at ${width}px`).toBe(2200);
    const frame = await page.locator(".rt-page").first().evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.round(frame), `story "${HOME}" page frame at ${width}px`).toBe(width);
  }
});

test(`${HOME}: section gap grows with width`, async ({ page }) => {
  for (const [width, gap] of [[390, "40px"], [900, "56px"], [1440, "64px"], [1680, "72px"]] as const) {
    await openStory(page, HOME, { width });
    expect(await css(page, '[data-testid="tools-section"]', "margin-top"), `story "${HOME}" section gap at ${width}px`).toBe(gap);
  }
});

// The 60% rule (DESIGN.md 2.10): at lg and up, a composition row fills at least 60% of its grid.
for (const [story, grid] of [[HOME, "hero"], [DASHBOARD, "chart-log"]] as const) {
  for (const width of [1120, 1440, 1920]) {
    test(`${story}: the ${grid} row fills its grid at ${width}px`, async ({ page }) => {
      await openStory(page, story, { width });
      const fill = await page.getByTestId(grid).evaluate((g) => {
        const gw = g.getBoundingClientRect().width;
        const items = Array.from(g.children).map((c) => c.getBoundingClientRect());
        const top = Math.round(items[0]!.top);
        const row = items.filter((r) => Math.round(r.top) === top);
        return row.reduce((sum, r) => sum + r.width, 0) / gw;
      });
      expect(fill, `story "${story}" ${grid} row fill at ${width}px`).toBeGreaterThanOrEqual(0.6);
    });
  }
}

test(`${DASHBOARD}: chart and log side by side from 1120px, stacked below`, async ({ page }) => {
  const sideBySide = () =>
    page.getByTestId("chart-log").evaluate((g) => {
      const [a, b] = Array.from(g.children).map((c) => Math.round(c.getBoundingClientRect().top));
      return a === b;
    });
  await openStory(page, DASHBOARD, { width: 1000 });
  expect(await sideBySide(), `story "${DASHBOARD}" at 1000px`).toBe(false);
  await openStory(page, DASHBOARD, { width: 1120 });
  expect(await sideBySide(), `story "${DASHBOARD}" at 1120px`).toBe(true);
});

for (const story of ALL) {
  test(`${story}: no horizontal scroll at 390 and 1440px, and axe clean`, async ({ page }) => {
    for (const width of [390, 1440]) {
      await openStory(page, story, { width });
      await expectNoHorizontalScroll(page, story);
    }
    await expectNoAxeViolations(page, story);
  });
}

test(`${FORMS}: the form stays at most 560px wide at 1920px`, async ({ page }) => {
  await openStory(page, FORMS, { width: 1920 });
  const width = await page.getByTestId("form-box").evaluate((el) => el.getBoundingClientRect().width);
  expect(width, `story "${FORMS}" form width`).toBeLessThanOrEqual(560);
});
