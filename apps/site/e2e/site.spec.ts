import { expect, test } from "@playwright/test";

const PAGES = ["/", "/bands/", "/gazette/"];

for (const path of PAGES) {
  test.describe(path, () => {
    test("has no sideways scroll at 390px, and the header stacks", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Theme" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

      // The three tabs fit inside the viewport as one group, each a full-height touch target.
      const tabs = await page.getByRole("navigation", { name: "Theme" }).getByRole("link").all();
      expect(tabs).toHaveLength(3);
      for (const tab of tabs) {
        const box = await tab.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(390);
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(await tab.evaluate((a) => a.scrollWidth <= a.clientWidth), `${await tab.innerText()} is not clipped`).toBe(true);
      }

      // The tabs that are not current print in the text ink, not the ground's link ink.
      const ink = (loc: ReturnType<typeof page.locator>) => loc.evaluate((el) => getComputedStyle(el).color);
      const text = await ink(page.locator(".rt-segmented__label").first());
      for (const tab of await page.locator(".rt-segmented__segment:not([aria-current])").all()) expect(await ink(tab)).toBe(text);

      // Wordmark, tab group and link row sit in three rows, one under the other.
      const y = async (loc: ReturnType<typeof page.locator>) => (await loc.first().boundingBox())!.y;
      const wordmark = await y(page.getByRole("banner").getByRole("link", { name: "riso-tape", exact: true }));
      const themes = await y(page.getByRole("navigation", { name: "Theme" }));
      const links = await y(page.getByRole("navigation", { name: "Primary" }));
      expect(themes).toBeGreaterThan(wordmark);
      expect(links).toBeGreaterThan(themes);

      // No phone bottom bar.
      await expect(page.locator(".rt-bottom-bar")).toHaveCount(0);
    });

    // The server's HTML has to fit a phone by itself: hydration comes later, or never.
    test("has no sideways scroll at 390px with JavaScript off", async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await context.close();
    });

    test("sets the page's own face, ground and margin", async ({ page }) => {
      await page.goto(path);
      const css = await page.evaluate(() => {
        const body = getComputedStyle(document.body);
        return { face: body.fontFamily, margin: body.margin, ground: getComputedStyle(document.documentElement).backgroundColor };
      });
      expect(css.face).toContain("Bricolage Grotesque");
      expect(css.margin).toBe("0px");
      expect(css.ground).not.toBe("rgba(0, 0, 0, 0)");
    });

    // The control: with motion allowed the Cassette's reels turn, so the next test can fail.
    test("animates the cassette reels when motion is allowed", async ({ browser }) => {
      const context = await browser.newContext({ reducedMotion: "no-preference" });
      const page = await context.newPage();
      await page.goto(path);
      await page.waitForLoadState("load");
      const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
      expect(running).toBeGreaterThan(0);
      await context.close();
    });

    test("runs no animation under reduced motion", async ({ browser }) => {
      const context = await browser.newContext({ reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(path);
      await page.waitForLoadState("load");
      const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
      expect(running).toBe(0);
      await context.close();
    });
  });
}

// The build reads the screen's file through a Turbopack rule that Vitest does not use, so check the real page.
for (const [path, file, name] of [
  ["/", "overprint-dashboard.tsx", "OverprintDashboard"],
  ["/bands/", "bands-launch.tsx", "BandsLaunch"],
  ["/gazette/", "gazette-results.tsx", "GazetteResults"],
]) {
  test(`${path} shows the code of the screen it runs, on a phone too`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    const code = page.getByRole("region", { name: file });
    await expect(code).toBeHidden();
    await page.getByText("See the code").click();
    await expect(code).toContainText('from "@datacrusade1999/riso-tape/react"');
    await expect(code).toContainText(`export function ${name}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

// The pictures are uploaded with the CI run ("site-screens"), to look at a change without building the site.
const SCREENS = [
  { path: "/", region: "Home resolver", picture: "overprint" },
  { path: "/bands/", region: "Turn any playlist into a party.", picture: "bands" },
  { path: "/gazette/", region: "Riverland Assembly, election night", picture: "gazette" },
];

for (const { path, region, picture } of SCREENS) {
  for (const width of [390, 1120, 1440, 1920]) {
    test(`${path} fits its screen at ${width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.getByRole("region", { name: region })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      // Gazette's charts build when they are first on screen, so show each one before the picture.
      for (const chart of await page.locator("[data-rt-build]").all()) {
        await chart.scrollIntoViewIfNeeded();
        await expect(chart).not.toHaveAttribute("data-rt-build", "wait");
      }
      await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity).length)).toBe(0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `test-results/screens/${picture}-${width}.png`, fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(errors).toEqual([]);
    });
  }
}
