import { test } from "@playwright/test";

// Draws the pictures shown when a link to the site is shared, from the real heroes. Run by hand after a hero changes:
//   SHARE=1 SITE_DIR=<built site> npm run test:e2e -w apps/site -- share
test.skip(!process.env.SHARE, "Only when asked: it writes to public/");

for (const [theme, path] of [["overprint", "/"], ["bands", "/bands/"], ["gazette", "/gazette/"]] as const) {
  test(`share picture, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    // The name, the lead and the cassette, in the middle of the picture. Links and the install line are too small to read there.
    await page.addStyleTag({ content: "header, .site-hero__links, .site-hero .rt-code { display: none !important } .site-hero { block-size: 630px; padding: 0 !important }" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/share-${theme}.png` });
  });
}
