// One sample check per helper, against the colour-roles story (#85). Component stories
// add their own spec files from batch 1 on.
import { expect, test } from "@playwright/test";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  forceColors,
  matches,
  openStory,
  PHONE,
  reduceMotion,
  WIDTHS,
} from "./helpers";

const STORY = "tokens-colour-roles--light";

test.describe(`${STORY}: viewport widths`, () => {
  for (const width of WIDTHS) {
    test(`${width}px renders with no horizontal scroll`, async ({ page }) => {
      await openStory(page, STORY, { width });
      expect(await page.evaluate(() => innerWidth), `story "${STORY}" viewport`).toBe(width);
      await expectNoHorizontalScroll(page, STORY);
    });
  }
});

test(`${STORY}: reduced motion reaches the story`, async ({ page }) => {
  await reduceMotion(page);
  await openStory(page, STORY);
  expect(await matches(page, "(prefers-reduced-motion: reduce)"), `story "${STORY}"`).toBe(true);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  expect(running, `story "${STORY}" has running animations under reduced motion`).toBe(0);
});

test(`${STORY}: forced colours keep the swatch borders`, async ({ page }) => {
  await forceColors(page);
  await openStory(page, STORY);
  expect(await matches(page, "(forced-colors: active)"), `story "${STORY}"`).toBe(true);
  const border = await page.locator("#storybook-root li span").first().evaluate((el) => getComputedStyle(el).borderTopWidth);
  expect(border, `story "${STORY}" swatch border under forced colours`).toBe("2px");
});

test.describe(`${STORY}: phone`, () => {
  test.use(PHONE);
  test("390px with a coarse pointer", async ({ page }) => {
    await openStory(page, STORY);
    expect(await matches(page, "(pointer: coarse)"), `story "${STORY}"`).toBe(true);
    expect(await page.evaluate(() => innerWidth), `story "${STORY}" viewport`).toBe(390);
    await expectNoHorizontalScroll(page, STORY);
  });
});

test(`${STORY}: axe with colour contrast on`, async ({ page }) => {
  await openStory(page, STORY);
  await expectNoAxeViolations(page, STORY);
});
