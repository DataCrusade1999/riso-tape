// Title, Steps and Disclosure (boards B26 and B27): what only a real browser lays out and paints.
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, openStory } from "./helpers";

for (const theme of ["overprint", "bands", "gazette"]) {
  for (const id of [`components-title--${theme}`, `components-steps--${theme}`, `components-disclosure--${theme}`]) {
    test(`${id}: axe at 1440px, and no sideways scroll at 390px`, async ({ page }) => {
      await openStory(page, id, { width: 1440 });
      await expectNoAxeViolations(page, id);
      await openStory(page, id, { width: 390 });
      await expectNoHorizontalScroll(page, id);
    });
  }

  test(`components-title--${theme}: every size stays at 40px or more on a small phone`, async ({ page }) => {
    await openStory(page, `components-title--${theme}`, { width: 320 });
    const sizes = await page.locator(".rt-title").evaluateAll((els) => els.map((el) => Number.parseFloat(getComputedStyle(el).fontSize)));
    expect(sizes).toHaveLength(5);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(40);
  });
}

test("a Title's second ink sits just off the words, prints with the ground and is out of forced colours", async ({ page }) => {
  await openStory(page, "components-title--overprint", { width: 1440 });
  const title = page.locator(".rt-title").first();
  const [ghost, words] = [title.locator(".rt-title__ghost"), title.locator(".rt-title__text")];
  const [a, b] = [(await ghost.boundingBox())!, (await words.boundingBox())!];
  expect(a.x - b.x).toBeGreaterThan(3);
  expect(a.y - b.y).toBeGreaterThan(3);
  expect(a.width).toBeCloseTo(b.width, 0);
  const blend = () => ghost.evaluate((el) => getComputedStyle(el).mixBlendMode);
  expect(await blend()).toBe("multiply");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(ghost).toBeHidden();
  await page.emulateMedia({ forcedColors: null });
  await openStory(page, "components-title--overprint-section", { width: 1440 });
  expect(await blend()).toBe("screen");
});

test("Steps put the content beside the text only when the list itself is wide", async ({ page }) => {
  const beside = async () => {
    const step = page.locator(".rt-steps__step").first();
    const [text, content] = [(await step.locator(".rt-steps__text").boundingBox())!, (await step.locator(".rt-steps__content").boundingBox())!];
    return content.x > text.x + text.width - 1;
  };
  await openStory(page, "components-steps--overprint", { width: 1440 });
  expect(await beside()).toBe(true);
  await openStory(page, "components-steps--narrow", { width: 1440 });
  expect(await beside()).toBe(false);
});

test("a Disclosure opens and closes from the keyboard, and one of a named group stays open", async ({ page }) => {
  await openStory(page, "components-disclosure--questions", { width: 900 });
  const open = () => page.locator("details").evaluateAll((els) => els.map((el) => (el as HTMLDetailsElement).open));
  expect(await open()).toEqual([true, false, false]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await open()).toEqual([false, false, false]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  expect(await open()).toEqual([false, true, false]);
  await page.locator("summary").nth(2).click();
  expect(await open()).toEqual([false, false, true]);
  for (const s of await page.locator("summary").all()) expect((await s.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
