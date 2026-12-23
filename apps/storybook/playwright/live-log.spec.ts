// LiveLog on the built Storybook (plan batch 5 acceptance).
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, openStory, PHONE, reduceMotion } from "./helpers";

const STATES = "components-livelog--states";
const STREAMING = "components-livelog--streaming";
const NARROW = "components-livelog--narrow";
const EMPTY = "components-livelog--empty";
const ERROR = "components-livelog--error-state";

test(`${STATES}: 12 rows of 48px in a fixed frame with a 2px navy border`, async ({ page }) => {
  await openStory(page, STATES, { width: 1280 });
  await expect(page.locator(".rt-log__row")).toHaveCount(12);
  const frame = page.locator(".rt-log__frame");
  const { height, border } = await frame.evaluate((el) => ({ height: el.getBoundingClientRect().height, border: getComputedStyle(el).borderTopWidth }));
  expect(height, `story "${STATES}" frame height`).toBe(12 * 48 + 4);
  expect(border).toBe("2px");
  const rowHeight = await page.locator(".rt-log__row").first().evaluate((el) => el.getBoundingClientRect().height);
  expect(rowHeight).toBeGreaterThanOrEqual(48);
});

test(`${STATES}: result chips differ by border and mark`, async ({ page }) => {
  await openStory(page, STATES, { width: 1280 });
  const style = (r: string) => page.locator(`.rt-log__result[data-result="${r}"]`).first().evaluate((el) => getComputedStyle(el).borderTopStyle);
  expect(await style("allowed")).toBe("solid");
  expect(await style("cached")).toBe("dotted");
  await expect(page.locator('.rt-log__result[data-result="blocked"] .rt-log__mark').first()).toBeVisible();
});

test(`${STREAMING}: rows keep arriving; hover freezes with the waiting bar; Catch up applies`, async ({ page }) => {
  await openStory(page, STREAMING, { width: 1280 });
  const first = () => page.locator(".rt-log__row .rt-log__domain").first().textContent();
  const time = () => page.locator(".rt-log__row .rt-log__time").first().textContent();
  const t1 = await time();
  await expect.poll(time, { timeout: 3000 }).not.toBe(t1);
  await page.locator(".rt-log__frame").hover();
  await expect(page.getByText(/^Paused while you read\. \d+ new\.$/)).toBeVisible({ timeout: 3000 });
  const frozen = await time();
  await page.waitForTimeout(1200);
  expect(await time(), `story "${STREAMING}" moved while hovered`).toBe(frozen);
  await page.getByRole("button", { name: "Catch up" }).click();
  await expect.poll(time).not.toBe(frozen);
  expect(await first()).toBeTruthy();
});

test(`${STREAMING}: Pause freezes the stream and says Resume`, async ({ page }) => {
  await openStory(page, STREAMING, { width: 1280 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.mouse.move(0, 0);
  const time = () => page.locator(".rt-log__row .rt-log__time").first().textContent();
  const frozen = await time();
  await page.waitForTimeout(1500);
  expect(await time()).toBe(frozen);
  await expect(page.getByRole("button", { name: "Resume" })).toHaveAttribute("aria-pressed", "true");
});

test(`${STREAMING}: reduced motion batches every 5 seconds with no slide-in`, async ({ page }) => {
  await reduceMotion(page);
  await openStory(page, STREAMING, { width: 1280 });
  const animations = await page.locator(".rt-log__list").evaluate((el) => el.getAnimations({ subtree: true }).length);
  expect(animations).toBe(0);
  const time = () => page.locator(".rt-log__row .rt-log__time").first().textContent();
  const t1 = await time();
  await page.waitForTimeout(2000);
  expect(await time(), `story "${STREAMING}" updated before 5s under reduced motion`).toBe(t1);
});

test(`${NARROW}: below 440px a row takes the two-line form with an expandable subject`, async ({ page }) => {
  await openStory(page, NARROW, { width: 1280 });
  const row = page.locator(".rt-log__row").first();
  await expect(row.locator(".rt-log__domain")).toBeHidden();
  const toggle = row.locator(".rt-log__domain-toggle");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
});

/** The frame shows whole rows: nothing to scroll while no row is open. */
const hiddenRows = (page: Page) => page.locator(".rt-log__frame").evaluate((el) => el.scrollHeight - el.clientHeight);

test(`${NARROW}: the frame fits its two-line rows`, async ({ page }) => {
  await openStory(page, NARROW, { width: 1280 });
  expect(await hiddenRows(page)).toBeLessThanOrEqual(0);
});

test.describe(`${STATES}: phone`, () => {
  test.use(PHONE);
  test("8 rows of 56px", async ({ page }) => {
    await openStory(page, STATES);
    await expect(page.locator(".rt-log__row")).toHaveCount(8);
    const h = await page.locator(".rt-log__row").first().evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBe(56);
    expect(await hiddenRows(page)).toBeLessThanOrEqual(0);
  });
});

test("empty and error states", async ({ page }) => {
  await openStory(page, EMPTY, { width: 1280 });
  await expect(page.getByText("Waiting for the first query")).toBeVisible();
  await openStory(page, ERROR, { width: 1280 });
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

for (const id of [STATES, NARROW, EMPTY, ERROR]) {
  test(`${id}: axe with colour contrast on`, async ({ page }) => {
    await openStory(page, id, { width: 1280 });
    await expectNoAxeViolations(page, id);
  });
}

// The domain's own box is one line of text; its ::before spreads the target over the row (DESIGN.md 3).
test(`${NARROW}: the whole row is the target that opens it, at least 48px high (#381)`, async ({ page }) => {
  await openStory(page, NARROW, { width: 390 });
  const rows = await page.locator(".rt-log__row").evaluateAll((els) =>
    els.slice(0, 5).map((row) => {
      // Inside the rule between rows, which belongs to neither target.
      const { left, right, top } = row.getBoundingClientRect();
      const height = row.clientHeight;
      const toggle = row.querySelector(".rt-log__domain-toggle");
      const hits = [1, height / 2, height - 1].map((down) => top + row.clientTop + down).flatMap((y) => [left + 4, right - 4].map((x) => document.elementFromPoint(x, y) === toggle));
      return { height, hits };
    }),
  );
  expect(rows).toHaveLength(5);
  for (const { height, hits } of rows) {
    expect(height).toBeGreaterThanOrEqual(48);
    expect(hits).toEqual(Array(6).fill(true));
  }
});
