// StatusBadge, Chip, FilterChip and Heartbeat on the built Storybook (plan batch 4 acceptance).
import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations, forceColors, openStory, PHONE, reduceMotion } from "./helpers";

const STATES = "components-statusbadge--states";
const LIVE = "components-statusbadge--live";

const css = (page: Page, testId: string, prop: string) =>
  page.getByTestId(testId).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe(STATES, () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, STATES, { width: 1280 });
  });

  test("each status has its word, its glyph and its border style", async ({ page }) => {
    const expected = {
      live: ["Live", "solid"],
      paused: ["Paused", "solid"],
      down: ["Down", "solid"],
      stale: ["Stale, 3 min", "dotted"],
      cached: ["Cached", "dashed"],
    } as const;
    for (const [status, [word, border]] of Object.entries(expected)) {
      const badge = page.getByTestId(`badge-${status}`);
      await expect(badge, `story "${STATES}" ${status} word`).toHaveText(word);
      await expect(badge.locator(`[data-glyph="${status}"]`)).toHaveCount(1);
      expect(await css(page, `badge-${status}`, "border-top-style"), `story "${STATES}" ${status} border`).toBe(border);
    }
  });

  test("badges are 18px 800; chips 14px 700", async ({ page }) => {
    expect(await css(page, "badge-live", "font-size")).toBe("18px");
    expect(await css(page, "badge-live", "font-weight")).toBe("800");
    expect(await css(page, "chip-public", "font-size")).toBe("14px");
    expect(await css(page, "chip-public", "font-weight")).toBe("700");
  });

  test("Down is a red fill with navy text, the same on the badge and the chip", async ({ page }) => {
    expect(await css(page, "badge-down", "background-color"), `story "${STATES}"`).toBe("rgb(245, 106, 118)");
    expect(await css(page, "badge-down", "color")).toBe("rgb(29, 35, 64)");
    expect(await css(page, "chip-down", "background-color")).toBe("rgb(245, 106, 118)");
  });

  test("filter chips: on is a navy fill with a check, off is outlined; 44px targets", async ({ page }) => {
    await expect(page.getByTestId("filter-on")).toHaveAttribute("aria-pressed", "true");
    expect(await css(page, "filter-on", "background-color")).toBe("rgb(29, 35, 64)");
    await expect(page.getByTestId("filter-on").locator(".rt-chip__check")).toBeVisible();
    await expect(page.getByTestId("filter-off").locator(".rt-chip__check")).toBeHidden();
    const target = await page.getByTestId("filter-off").evaluate((el) => parseFloat(getComputedStyle(el, "::before").minHeight));
    expect(target, `story "${STATES}" filter chip target`).toBeGreaterThanOrEqual(44);
  });

  test("heartbeat: the long time text on desktop", async ({ page }) => {
    await expect(page.getByTestId("heartbeat").locator(".rt-heartbeat__long")).toBeVisible();
    await expect(page.getByTestId("heartbeat").locator(".rt-heartbeat__short")).toBeHidden();
  });

  test("axe with colour contrast on", async ({ page }) => {
    await expectNoAxeViolations(page, STATES);
  });
});

test(`${STATES}: forced colours keep every word and glyph`, async ({ page }) => {
  await forceColors(page);
  await openStory(page, STATES, { width: 1280 });
  for (const status of ["live", "paused", "down", "stale", "cached"]) {
    await expect(page.getByTestId(`badge-${status}`).locator("svg")).toBeVisible();
  }
});

test.describe(`${STATES}: phone`, () => {
  test.use(PHONE);
  test("heartbeat shortens to \"12s ago\"; filter chips get 48px targets", async ({ page }) => {
    await openStory(page, STATES);
    await expect(page.getByTestId("heartbeat").locator(".rt-heartbeat__short")).toBeVisible();
    await expect(page.getByTestId("heartbeat").locator(".rt-heartbeat__long")).toBeHidden();
    const target = await page.getByTestId("filter-off").evaluate((el) => parseFloat(getComputedStyle(el, "::before").minHeight));
    expect(target).toBeGreaterThanOrEqual(48);
  });
});

test(`${LIVE}: the dot beats on reports; reduced motion fills instead of scaling`, async ({ page }) => {
  await openStory(page, LIVE, { width: 1280 });
  const dot = page.getByTestId("live-heartbeat").locator(".rt-heartbeat__dot");
  await expect(dot).toHaveAttribute("data-beat", /^[ab]$/, { timeout: 5000 });
  expect(await dot.evaluate((el) => getComputedStyle(el).animationName)).toMatch(/^rt-beat-[ab]$/);
  await reduceMotion(page);
  await openStory(page, LIVE, { width: 1280 });
  await expect(dot).toHaveAttribute("data-beat", /^[ab]$/, { timeout: 5000 });
  expect(await dot.evaluate((el) => getComputedStyle(el).animationName)).toMatch(/^rt-beat-fill-[ab]$/);
});
