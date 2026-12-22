// The Indian scripts' faces (DESIGN.md 14.4, #263): what the browser really sets each script in.
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

const ID = "foundations-indian-scripts--faces";
const FACES: Record<string, string> = {
  hi: "Anek Devanagari", bn: "Anek Bangla", ta: "Anek Tamil", te: "Anek Telugu", gu: "Anek Gujarati", pa: "Anek Gurmukhi",
  kn: "Anek Kannada", ml: "Anek Malayalam", or: "Anek Odia", ur: "Noto Nastaliq Urdu", sat: "Noto Sans Ol Chiki",
};

test("each script prints in its own face, and digits in Bricolage", async ({ page }) => {
  await openStory(page, ID, { width: 1280 });
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  for (const [lang, face] of Object.entries(FACES)) {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: `table span[lang="${lang}"]` });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    const used = fonts.filter((f) => f.isCustomFont).map((f) => f.familyName.replace(/ (Thin|Light|Regular|Medium|SemiBold|Bold|ExtraBold)$/, ""));
    expect(used.some((f) => f.startsWith(face)), `${lang}: ${used}`).toBe(true);
    expect(used.some((f) => f.startsWith("Bricolage")), `${lang}: ${used}`).toBe(true);
    expect(fonts.every((f) => f.isCustomFont), `${lang}: ${fonts.map((f) => f.familyName)}`).toBe(true);
  }
  await expectNoAxeViolations(page, ID);
});

test("a page in a script's language puts that face first", async ({ page }) => {
  await openStory(page, ID, { width: 1280 });
  const second = (lang: string) =>
    page.evaluate((l) => {
      document.documentElement.lang = l;
      return getComputedStyle(document.documentElement).getPropertyValue("--rt-font-family-text").split(",")[1]!.trim();
    }, lang);
  expect(await second("en")).toBe('"Anek Devanagari"');
  expect(await second("bn")).toBe('"Anek Bangla"');
  expect(await second("ur")).toBe('"Noto Nastaliq Urdu"');
});
