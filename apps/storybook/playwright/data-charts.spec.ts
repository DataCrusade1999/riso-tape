// The data charts and the research table (DESIGN.md 14.8, boards G6 to G8; #266, #268 to #270):
// what jsdom cannot see. The theme sweeps open every story in Gazette and in the dark themes.
import { expect, type Locator, test } from "@playwright/test";
import { expectNoAxeViolations, forceColors, openStory, reduceMotion } from "./helpers";
import { storiesExcept } from "./theme-sweep";

const CHARTS = storiesExcept([/^(?!data-charts--)/]);
const box = async (l: Locator) => (await l.boundingBox())!;

for (const id of CHARTS) {
  test(`${id}: axe with every table open, and no sideways scroll on a phone`, async ({ page }) => {
    await reduceMotion(page);
    await openStory(page, id, { width: 1280 });
    for (const summary of await page.getByText("Show as table").all()) await summary.click();
    await expectNoAxeViolations(page, id);
    await openStory(page, id, { width: 390 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page, id);
  });
}

test("a narrow ShareBar moves its labels into a list and its sides over the bar", async ({ page }) => {
  await openStory(page, "data-charts--share-of-a-whole", { width: 1280 });
  await expect(page.locator(".rt-share__label").first()).toBeVisible();
  await expect(page.locator(".rt-key b").first()).toBeHidden();
  await openStory(page, "data-charts--share-of-a-whole", { width: 390 });
  await expect(page.locator(".rt-share__label").first()).toBeHidden();
  await expect(page.locator(".rt-key b").first()).toHaveText("74");
});

test("bars keep to one scale beside long numbers", async ({ page }) => {
  await reduceMotion(page);
  for (const width of [390, 1280]) {
    await openStory(page, "data-charts--long-numbers", { width });
    const widths = (selector: string) => page.locator(selector).evaluateAll((all) => all.map((b) => b.getBoundingClientRect().width));
    const [a, b, c, d] = await widths(".rt-compare__bar");
    for (const [got, share] of [[b!, 0.5], [c!, 0.25], [d!, 0.75]] as const) expect(got / a!).toBeCloseTo(share, 1);
    const deltas = await widths(".rt-delta .rt-ink");
    for (const [up, half, down] of [deltas.slice(0, 3), [deltas[3], deltas[4], deltas[6]]]) {
      expect(up!).toBeGreaterThan(60);
      expect(half! / up!).toBeCloseTo(0.5, 1);
      expect(down! / up!).toBeCloseTo(0.75, 1);
    }
    // A row with its number beside the bar keeps to 30px.
    if (width === 1280) expect(await page.locator(".rt-delta").first().locator("li").evaluateAll((all) => all.map((l) => l.getBoundingClientRect().height))).toEqual([30, 30, 30]);
    // In the narrow card every number goes under its bar, the shortest one too.
    const under = await page.locator(".rt-delta").nth(1).locator(".rt-delta__end").evaluateAll((all) => all.map((e) => e.lastElementChild!.getBoundingClientRect().top >= e.firstElementChild!.getBoundingClientRect().bottom));
    expect(under).toEqual([true, true, true, true]);
    // And no number runs out of its row.
    expect(await page.locator(".rt-compare__line, .rt-delta__end").evaluateAll((all) => all.filter((l) => l.scrollWidth > l.clientWidth).length)).toBe(0);
  }
  // A number with words in it, longer than the narrow card's side, breaks at a space.
  const card = page.locator(".rt-delta").nth(1);
  await card.locator(".rt-delta__value > span").evaluateAll((all) => all.forEach((e) => (e.textContent = "+₹ 12,34,56,789 crore a year")));
  expect(await card.locator(".rt-delta__end").evaluateAll((all) => all.filter((l) => l.scrollWidth > l.clientWidth).length)).toBe(0);
});

test("a tooltip stays inside its chart, for the pointer and the keys", async ({ page }) => {
  await reduceMotion(page);
  for (const [id, plot] of [
    ["data-charts--share-of-a-whole", ".rt-share__plot"],
    ["data-charts--over-time", ".rt-time__plot"],
    ["data-charts--map", ".rt-map"],
  ] as const) {
    for (const width of id.endsWith("map") ? [1280] : [390, 1280]) {
      await openStory(page, id, { width });
      const chart = page.locator(plot);
      const tip = page.locator(".rt-tooltip");
      await expect(tip).toHaveCount(0);
      await chart.focus();
      const outer = await box(page.locator(".rt-data"));
      for (const key of ["Home", "End", "ArrowLeft"]) {
        await page.keyboard.press(key);
        const t = await box(tip);
        expect(t.x, `${id} ${key} at ${width}`).toBeGreaterThanOrEqual(outer.x - 1);
        expect(t.x + t.width, `${id} ${key} at ${width}`).toBeLessThanOrEqual(outer.x + outer.width + 1);
      }
      await page.keyboard.press("Escape");
      await expect(tip).toHaveCount(0);
    }
  }
});

test("the crosshair snaps to the nearest point, and leaves with the pointer", async ({ page }) => {
  await openStory(page, "data-charts--over-time", { width: 1280 });
  const plot = await box(page.locator(".rt-time__plot"));
  await page.mouse.move(plot.x + plot.width - 20, plot.y + 60);
  await expect(page.locator(".rt-tooltip")).toContainText("2016");
  const cross = await box(page.locator(".rt-time__cross"));
  expect(Math.abs(cross.x + cross.width / 2 - (plot.x + plot.width))).toBeLessThan(2);
  await page.mouse.move(5, 5);
  await expect(page.locator(".rt-tooltip")).toHaveCount(0);
});

test("a map is picked by a click, and a phone reads a ranked list in its place", async ({ page }) => {
  await openStory(page, "data-charts--map", { width: 1280 });
  await expect(page.locator(".rt-map__ranked")).toBeHidden();
  await page.locator('.rt-map__shape[data-i="1"]').click();
  await expect(page.locator(".rt-map__selected")).toHaveCount(1);
  await expect(page.locator(".rt-tooltip")).toContainText("Saltcoast");
  await openStory(page, "data-charts--map", { width: 390 });
  await expect(page.locator(".rt-map")).toBeHidden();
  await expect(page.locator(".rt-map__ranked li").first()).toHaveText("Northmoor44");
});

test("charts build once under Gazette, and stand still under reduced motion", async ({ page }) => {
  const names = () => page.locator("[data-rt-motion]").evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).animationName))].sort());
  await openStory(page, "data-charts--over-time", { width: 1280, globals: "theme:gazette" });
  expect(await names()).toEqual(["rt-data-draw"]);
  await openStory(page, "data-charts--house", { width: 1280, globals: "theme:gazette" });
  expect(await names()).toEqual(["rt-data-fill"]);
  await reduceMotion(page);
  await openStory(page, "data-charts--house", { width: 1280, globals: "theme:gazette" });
  expect(await names()).toEqual(["none"]);
});

test("forced colours keep the inks and outline them", async ({ page }) => {
  await forceColors(page);
  await openStory(page, "data-charts--share-of-a-whole", { width: 1280 });
  const ink = await page.locator(".rt-ink").first().evaluate((e) => ({ fill: getComputedStyle(e).backgroundColor, edge: getComputedStyle(e).outlineColor, text: getComputedStyle(document.body).color }));
  expect(ink.fill).toBe("rgb(234, 99, 12)");
  expect(ink.edge).not.toBe("rgba(0, 0, 0, 0)");
});

test("every shape has an edge on a dark panel", async ({ page }) => {
  await openStory(page, "data-charts--share-of-a-whole", { width: 1280, globals: "theme:gazette-dark" });
  const edges = await page.locator(".rt-ink").evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).outlineColor))]);
  expect(edges).toEqual(["rgb(247, 245, 239)"]);
});

test("a sticky header stays at the top of its box, over the rows", async ({ page }) => {
  const id = "components-datatable--research-in-a-box";
  await openStory(page, id, { width: 1280 });
  const region = page.getByRole("region", { name: "Seats by margin" });
  await region.evaluate((e) => e.scrollTo(0, 150));
  const [outer, head] = [await box(region), await box(region.locator("thead"))];
  expect(Math.abs(head.y - outer.y)).toBeLessThanOrEqual(1);
  const covered = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("thead") !== null, { x: outer.x + 20, y: outer.y + 20 });
  expect(covered).toBe(true);
  await expectNoAxeViolations(page, id);
});

test("a sticky header stays at the top of the page when the table does not scroll", async ({ page }) => {
  await openStory(page, "components-datatable--research", { width: 1280, height: 400 });
  await page.evaluate(() => scrollTo(0, 260));
  const head = await box(page.locator(".rt-table thead"));
  expect(Math.abs(head.y)).toBeLessThanOrEqual(1);
});

test("a sticky header sticks in a long table with no maxHeight, and keeps its rule in forced colours", async ({ page }) => {
  await forceColors(page);
  await openStory(page, "components-datatable--research-in-a-box", { width: 1280, height: 400 });
  const region = page.getByRole("region", { name: "Seats by margin" });
  // As if the caller had set none.
  await region.evaluate((e) => e.style.removeProperty("max-block-size"));
  await region.evaluate((e) => e.scrollTo(0, 100));
  const [outer, head] = [await box(region), await box(region.locator("thead"))];
  expect(outer.height).toBeLessThanOrEqual(321);
  expect(Math.abs(head.y - outer.y)).toBeLessThanOrEqual(1);
  // The rule is the stuck cells' own, not a collapsed border, which would scroll away.
  const rule = await region.getByRole("columnheader", { name: "Region" }).evaluate((e) => ((s) => [s.borderBottomWidth, s.borderBottomStyle, s.borderCollapse])(getComputedStyle(e)));
  expect(rule).toEqual(["4px", "solid", "separate"]);
});

test("a phone's records end with the totals, and a cell's bar stays inside them", async ({ page }) => {
  const id = "components-datatable--research";
  await openStory(page, id, { width: 390 });
  await expect(page.locator(".rt-data-table__record").last()).toContainText("All 6 seats");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expectNoAxeViolations(page, id);
});
