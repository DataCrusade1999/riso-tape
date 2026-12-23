import { expect, test } from "@playwright/test";

const PAGES = ["/", "/bands/", "/gazette/"];

for (const path of PAGES) {
  test.describe(path, () => {
    test("has no sideways scroll at 390px, and the header is one row", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await page.locator(".site-look__themes > summary").click();
      await expect(page.getByRole("navigation", { name: "Theme" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

      // The three themes fit inside the viewport, each a full-height touch target.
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

      // Those that are not current print in the text ink, not the ground's link ink.
      const ink = (loc: ReturnType<typeof page.locator>) => loc.evaluate((el) => getComputedStyle(el).color);
      const text = await ink(page.locator(".site-look__themes > .rt-menu__list"));
      for (const tab of await page.locator(".rt-menu__item:not([aria-current])").all()) expect(await ink(tab)).toBe(text);

      // The wordmark and the links share a row, and the menu opens under it.
      const y = async (loc: ReturnType<typeof page.locator>) => (await loc.first().boundingBox())!.y;
      const wordmark = await y(page.getByRole("banner").getByRole("link", { name: "riso-tape", exact: true }));
      const themes = await y(page.getByRole("navigation", { name: "Theme" }));
      const links = await y(page.getByRole("navigation", { name: "Primary" }));
      expect(Math.abs(links - wordmark)).toBeLessThan(16);
      expect(themes).toBeGreaterThan(links + 40);

      // No phone bottom bar.
      await expect(page.locator(".rt-bottom-bar")).toHaveCount(0);
    });

    // 320px is WCAG 1.4.10. The server's HTML has to fit by itself: hydration comes later, or never.
    for (const width of [320, 390]) {
      for (const javaScriptEnabled of [true, false]) {
        test(`has no sideways scroll at ${width}px with JavaScript ${javaScriptEnabled ? "on" : "off"}`, async ({ browser }) => {
          const context = await browser.newContext({ javaScriptEnabled, viewport: { width, height: 844 } });
          const page = await context.newPage();
          await page.goto(path, { waitUntil: "networkidle" });
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          await context.close();
        });
      }
    }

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
      test.skip(path === "/gazette/", "Its hero is a chart: no cassette");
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
      // Gazette's charts build when they are first on screen, so show each one before the picture. A chart has no state until it hydrates.
      await expect.poll(() => page.locator("[data-rt-motion]").evaluateAll((marks) => marks.filter((m) => !m.closest("[data-rt-build]")).length)).toBe(0);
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

for (const width of [320, 390, 1120]) {
  test(`every docs page fits ${width}px, with no errors`, async ({ page, request }) => {
    test.setTimeout(180_000);
    const paths = [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>https:\/\/[^/]+(\/docs\/[^<]*)<\/loc>/g)].map((m) => m[1]!);
    expect(paths.length).toBeGreaterThan(30);
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(`${page.url()}: ${m.text()}`));
    page.on("pageerror", (e) => problems.push(`${page.url()}: ${e}`));
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(path);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      if (wide > width) problems.push(`${path} is ${wide}px wide`);
    }
    expect(problems).toEqual([]);
    await page.goto("/docs/button/");
    await page.screenshot({ path: `test-results/screens/docs-button-${width}.png`, fullPage: true });
  });
}

test("the Bands launch page's two buttons stand in line (#427)", async ({ page }) => {
  await page.goto("/bands/");
  const pitch = page.locator(".launch__pitch");
  for (const width of [390, 1120, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const [text, field, start, how] = await Promise.all(
      [pitch.locator("> p").first(), pitch.getByLabel("Email"), pitch.getByRole("button", { name: "Start a mix" }), pitch.getByRole("link", { name: "See how it works" })].map(async (part) => (await part.boundingBox())!),
    );
    expect(Math.abs(how!.x - text!.x), `${width}px`).toBeLessThan(1);
    if (start!.x > field!.x + field!.width) expect(Math.abs(start!.y + start!.height / 2 - field!.y - field!.height / 2), `${width}px`).toBeLessThan(1);
    else expect(start!.y, `${width}px`).toBeGreaterThan(field!.y + field!.height);
    await pitch.screenshot({ path: `test-results/screens/launch-${width}.png` });
  }
});

test("a Menu's delete asks first, and Cancel gives the focus back to the menu's button (#424)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/menu/");
  const more = page.locator(".docs-example__stage summary", { hasText: "More" });
  await more.click();
  const box = (await page.locator(".docs-example__stage .rt-menu[open] > .rt-menu__list").boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/screens/docs-menu-390.png" });
  await page.getByRole("button", { name: "Delete loop" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(more).toBeFocused();
});
