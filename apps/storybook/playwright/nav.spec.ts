// Navigation (plan 3.21, batch 10): exactly one "Primary" navigation at each width.
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

const SITE = "components-navigation--site";

for (const [width, which] of [
  [1280, "header"],
  [390, "bottom bar"],
] as const) {
  test(`${SITE}: one Primary nav at ${width}px (the ${which})`, async ({ page }) => {
    await openStory(page, SITE, { width });
    const navs = page.getByRole("navigation", { name: "Primary" });
    await expect(navs, `story "${SITE}" at ${width}px`).toHaveCount(1);
    const inBar = await navs.evaluate((el) => el.classList.contains("rt-bottom-bar"));
    expect(inBar).toBe(which === "bottom bar");
  });
}

test(`${SITE}: the skip link is the first tab stop and shows on focus`, async ({ page }) => {
  await openStory(page, SITE, { width: 1280 });
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const top = await skip.evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
});

test(`${SITE}: bottom bar slots are at least 64px wide and tall`, async ({ page }) => {
  await openStory(page, SITE, { width: 390 });
  const boxes = await page.locator(".rt-bottom-bar__slot").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  expect(boxes.length).toBe(5);
  for (const b of boxes) {
    expect(b.width).toBeGreaterThanOrEqual(64);
    expect(b.height).toBeGreaterThanOrEqual(64);
  }
});

test(`${SITE}: the header's wordmark and the footer's note take a dark ground's ink`, async ({ page }) => {
  await openStory(page, SITE, { width: 1280, globals: "theme:bands;ground:ultraviolet" });
  const ground = await page.locator("[data-rt-ground]").first().evaluate((el) => getComputedStyle(el).color);
  for (const part of [".rt-site-header__wordmark", ".rt-footer__wordmark", ".rt-footer__note"])
    expect(await page.locator(part).evaluate((el) => getComputedStyle(el).color), part).toBe(ground);
});

test(`${SITE}: axe with colour contrast on`, async ({ page }) => {
  await openStory(page, SITE, { width: 1280 });
  await expectNoAxeViolations(page, SITE);
});

// Codex on #329: short links fit beside the wordmark, so the row has to come from the header itself.
for (const group of ["with", "without"] as const) {
  test(`stacked phone links sit on their own row ${group} a second group`, async ({ page }) => {
    await openStory(page, "components-navigation--second-group", { width: 640 });
    if (group === "without") await page.locator(".rt-site-header__secondary").evaluate((el) => el.remove());
    const wordmark = await page.locator(".rt-site-header__wordmark").boundingBox();
    const links = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
    expect(links!.y).toBeGreaterThanOrEqual(wordmark!.y + wordmark!.height);
  });
}

// Board W8m (#387): a site's header is two rows on the narrowest phone, and nothing runs out of it.
for (const width of [320, 390]) {
  test(`inline phone links: two rows at ${width}px, with 48px targets`, async ({ page }) => {
    await openStory(page, "components-navigation--inline-on-phones", { width });
    const header = page.getByRole("banner");
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(130);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const wordmark = (await page.locator(".rt-site-header__wordmark").boundingBox())!;
    const links = page.getByRole("navigation", { name: "Primary" }).getByRole("link");
    await expect(links).toHaveText(["Writing", "About"]);
    for (const link of await links.all()) {
      const box = (await link.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.y).toBeLessThan(wordmark.y + wordmark.height);
    }
    const row = (await page.locator(".rt-segmented__row").boundingBox())!;
    const button = (await page.getByRole("button", { name: "Print" }).boundingBox())!;
    expect(button.x).toBeGreaterThanOrEqual(row.x + row.width);
    for (const tab of await page.getByRole("navigation", { name: "Edition" }).getByRole("link").all()) {
      const box = (await tab.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.x + box.width).toBeLessThanOrEqual(row.x + row.width);
      expect(await tab.evaluate((a) => a.scrollWidth <= a.clientWidth), `${await tab.innerText()} is not clipped`).toBe(true);
    }
    // The rows are read in the order they are seen.
    const order: string[] = [];
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? ""));
    }
    expect(order).toEqual(["Your Name", "Writing", "About", "Daily", "Weekly", "Archive", "Print"]);
  });
}
