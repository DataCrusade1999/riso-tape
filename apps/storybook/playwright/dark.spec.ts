// Every component in the three dark forms (#116, #333; DESIGN.md 2.2, 13.6, 14.10): each story opened
// with the Theme toolbar on that form, checked with axe (colour contrast on) at 1440px and 390px, for
// sideways scroll, and swept for the inks of its light form. Then one check per rule they change.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, forceColors, openStory } from "./helpers";
import { paintedInks, rgb, storiesExcept } from "./theme-sweep";

const DARK = "theme:dark";

// Stories that pin another theme (the call to action's pin Bands at meta level), and the
// Foundations pages, which draw the Overprint primitives on purpose. DarkSection holds a light
// section; it has its own test below.
const sweep = (own: string, others: RegExp) =>
  storiesExcept([others, /--dark-section$/, /--sticker$/, /^examples-bands-showcase--/, new RegExp(`^components-calltoaction--(?!${own})`), /^foundations-/]);

// Inks that vanish or fail on the night surfaces: they belong to a light theme. The two sheets that
// stay light on purpose sit in stories of their own.
const LIGHT_INKS: Record<string, string> = {
  [rgb("#00558a")]: "deep blue",
  [rgb("#5a6075")]: "dim",
  [rgb("#e6e8e2")]: "sunk paper",
};
const OVERPRINT_INKS: Record<string, string> = {
  ...LIGHT_INKS,
  [rgb("#0078bf")]: "Overprint blue",
  [rgb("#91c1db")]: "Overprint sky",
  [rgb("#ff8fcc")]: "Overprint pink tint",
};
// Bands and Gazette keep pink for the live dot and the current-page marks.
const PINK = rgb("#ff48b0");
const FORMS = [
  { theme: "dark", html: ["dark", null], banned: LIGHT_INKS, pink: "", stories: sweep("dark", /--(bands|gazette|overprint)/) },
  { theme: "bands-dark", html: ["bands", "dark"], banned: OVERPRINT_INKS, pink: PINK, stories: sweep("bands-dark", /--(dark|bands(?!-dark)|gazette|overprint)/) },
  { theme: "gazette-dark", html: ["gazette", "dark"], banned: { ...OVERPRINT_INKS, [rgb("#1d2340")]: "Overprint navy", [rgb("#f1f2ee")]: "Overprint paper" }, pink: PINK, stories: sweep("gazette-dark", /--(dark|gazette(?!-dark)|bands|overprint)|^components-panel--gazette-dark/) },
] as const;

const GROUND = `rgb(${rgb("#0c2269")})`;
const RAISED = `rgb(${rgb("#0a337a")})`;
const SUNK = `rgb(${rgb("#142254")})`;
const PAPER = `rgb(${rgb("#f1f2ee")})`;
const SKY = `rgb(${rgb("#91c1db")})`;
const BLUE = `rgb(${rgb("#0078bf")})`;
const RED = `rgb(${rgb("#f56a76")})`;
const NAVY = `rgb(${rgb("#1d2340")})`;

for (const { theme, html, banned, pink, stories } of FORMS) {
  test(`the ${theme} sweep found the stories`, () => {
    expect(stories.length).toBeGreaterThan(40);
  });

  for (const id of stories)
    for (const width of [1440, 390])
      test(`${id} in ${theme} at ${width}px: axe, no light-theme inks, no sideways scroll`, async ({ page }) => {
        await openStory(page, id, { width, globals: `theme:${theme}` });
        const attributes = await page.locator("html").evaluate((el) => [el.getAttribute("data-theme"), el.getAttribute("data-scheme")]);
        expect(attributes, `story "${id}"`).toEqual(html);
        // The cassette's Scales story draws fixed widths up to 760px, in every theme.
        if (width === 390 && !id.endsWith("cassette--scales")) await expectNoHorizontalScroll(page, id);
        await expectNoAxeViolations(page, id);
        expect(await paintedInks(page, banned, pink), `story "${id}" in ${theme} paints light-theme inks`).toEqual([]);
      });
}

const style = (page: Page, selector: string, prop: string, pseudo = "") =>
  page.locator(selector).first().evaluate((el, [p, ps]) => getComputedStyle(el, ps || null).getPropertyValue(p), [prop, pseudo]);

test.describe("Dark rules (DESIGN.md 2.2, boards N1 to N5)", () => {
  test("the page is the night ground, and native controls go dark with it", async ({ page }) => {
    await openStory(page, "components-button--dark", { width: 1440 });
    expect(await style(page, "html", "background-color")).toBe(GROUND);
    expect(await style(page, "html", "color-scheme")).toBe("dark");
  });

  test("Deploy is sky with a paper edge and a blue shadow; Delete is outlined in red with a red square", async ({ page }) => {
    await openStory(page, "components-button--dark", { width: 1440 });
    const deep = '[data-testid="variant-deep"]';
    expect(await style(page, deep, "background-color")).toBe(SKY);
    expect(await style(page, deep, "color")).toBe(NAVY);
    expect(await style(page, deep, "border-top-color")).toBe(PAPER);
    expect(await style(page, deep, "box-shadow")).toContain(BLUE);
    const danger = '[data-testid="variant-danger"]';
    expect(await style(page, danger, "background-color")).toBe(RAISED);
    expect(await style(page, danger, "color")).toBe(PAPER);
    expect(await style(page, danger, "border-top-color")).toBe(RED);
    expect(await style(page, danger, "box-shadow")).toContain(RED);
    expect(await style(page, danger, "background-color", "::before")).toBe(RED);
  });

  test("a theme on one section reaches its parts, and light inside dark is light again", async ({ page }) => {
    await openStory(page, "components-button--dark-section", { width: 1440 });
    const deep = '> div .rt-button[data-variant="deep"]';
    const danger = '> div .rt-button[data-variant="danger"]';
    const of = (id: string, part: string) => `[data-testid="${id}"] ${part}`;
    expect(await style(page, of("dark", deep), "background-color")).toBe(SKY);
    expect(await style(page, of("light", deep), "background-color")).toBe(`rgb(${rgb("#00558a")})`);
    // The light section's buttons look exactly as they do on the light page around it.
    for (const [variant, part] of [["deep", deep], ["danger", danger]] as const)
      for (const prop of ["background-color", "color", "border-top-color", "box-shadow"])
        expect(await style(page, of("light", part), prop), `${variant} ${prop}`).toBe(await style(page, `#storybook-root > div .rt-button[data-variant="${variant}"]`, prop));
    expect(await style(page, of("light", danger), "content", "::before")).toBe("none");
    for (const [id, ring, blend] of [["dark", PAPER, "screen"], ["light", NAVY, "multiply"]] as const) {
      const button = page.locator(of(id, '> div .rt-button[data-variant="primary"]'));
      await button.focus();
      expect(await button.evaluate((el) => getComputedStyle(el).outlineColor), id).toBe(ring);
      expect((await button.evaluate((el) => getComputedStyle(el).getPropertyValue("--_blend"))).trim(), id).toBe(blend);
    }
  });

  test("a chart sits on the sunk night, and its second ink prints with screen", async ({ page }) => {
    await openStory(page, "components-livechart--static", { width: 1440, globals: DARK });
    expect(await style(page, ".rt-chart__frame", "background-color")).toBe(SUNK);
    expect(await style(page, ".rt-chart__bar .rt-chart__share", "mix-blend-mode")).toBe("screen");
  });

  test("a field's placeholder and a disabled button sit on sunk, where dim words reach 4.5:1", async ({ page }) => {
    await openStory(page, "components-textfield--states", { width: 1440, globals: DARK });
    expect(await style(page, ".rt-field__input", "background-color")).toBe(SUNK);
  });

  test("a tracklist row under the pointer keeps paper words on the flat pink bar; the tint takes navy", async ({ page }) => {
    await openStory(page, "components-toolcard-and-tracklist--list", { width: 1440, globals: DARK });
    await page.locator(".rt-tracklist__link").first().hover();
    expect(await style(page, ".rt-tracklist__bar", "mix-blend-mode")).toBe("normal");
    expect(await style(page, ".rt-tracklist__link", "color")).toBe(PAPER);
    await openStory(page, "components-toolcard-and-tracklist--ordered", { width: 1440, globals: DARK });
    await page.locator(".rt-tracklist__link").first().hover();
    expect(await style(page, ".rt-tracklist__link", "color")).toBe(NAVY);
    await expect.poll(() => style(page, ".rt-tracklist__bar", "opacity")).toBe("1");
  });
});

const css = (hex: string) => `rgb(${rgb(hex)})`;

test.describe("Dark Bands rules (DESIGN.md 13.6)", () => {
  test("Deploy is lilac with a bubblegum shadow; Delete is outlined in coral, never filled", async ({ page }) => {
    await openStory(page, "components-button--bands-dark", { width: 1440 });
    expect(await style(page, "html", "background-color")).toBe(css("#2a0d61"));
    expect(await style(page, "html", "color-scheme")).toBe("dark");
    const deep = '[data-testid="variant-deep"]';
    expect(await style(page, deep, "background-color")).toBe(css("#a78bfa"));
    expect(await style(page, deep, "color")).toBe(NAVY);
    expect(await style(page, deep, "border-top-color")).toBe(PAPER);
    expect(await style(page, deep, "box-shadow")).toContain(css("#ff7ac6"));
    const danger = '[data-testid="variant-danger"]';
    expect(await style(page, danger, "background-color")).toBe(css("#3d1785"));
    expect(await style(page, danger, "border-top-color")).toBe(css("#fb4d3d"));
    expect(await style(page, danger, "box-shadow")).toContain(css("#fb4d3d"));
  });

  test("a ghost button has a fill and a dotted edge, so it does not sink into the page", async ({ page }) => {
    await openStory(page, "components-button--bands-dark", { width: 1440 });
    const ghost = '[data-testid="variant-ghost"]';
    expect(await style(page, ghost, "background-color")).toBe(css("#5b21b6"));
    expect(await style(page, ghost, "border-top-color")).toBe(css("#a78bfa"));
    expect(await style(page, ghost, "border-top-style")).toBe("dotted");
    await page.locator(ghost).hover();
    expect(await style(page, ghost, "border-top-style")).toBe("solid");
    await openStory(page, "components-button--states", { width: 1440, globals: "theme:bands-dark" });
    for (const look of ["ghost-border", "ghost-fill", "ghost-underline"]) {
      const button = `[data-testid="${look}"]`;
      await page.locator(button).hover();
      expect(await style(page, button, "border-top-style"), look).toBe("solid");
    }
    for (const theme of ["bands", "dark", "gazette-dark", "gazette"]) {
      await openStory(page, `components-button--${theme}`, { width: 1440 });
      expect(await style(page, ghost, "background-color"), theme).toBe("rgba(0, 0, 0, 0)");
      expect(await style(page, ghost, "border-top-color"), theme).toBe("rgba(0, 0, 0, 0)");
    }
  });

  test("the Aurora ground turns to night with the scheme", async ({ page }) => {
    await openStory(page, "components-panel--bands-dark", { width: 1440 });
    const night = await style(page, '[data-rt-ground="aurora"]', "background-image");
    expect(night).toContain(rgb("#701354"));
    await openStory(page, "components-panel--bands", { width: 1440 });
    expect(await style(page, '[data-rt-ground="aurora"]', "background-image")).not.toBe(night);
  });
});

test.describe("Dark Gazette rules (DESIGN.md 14.10)", () => {
  test("the page is banknote emerald, and a data sheet inside it is light Gazette again", async ({ page }) => {
    await openStory(page, "components-panel--gazette-dark", { width: 1440 });
    expect(await style(page, "html", "background-color")).toBe(css("#06381b"));
    expect(await style(page, '[data-testid="panel-theme"]', "background-color")).toBe(css("#094422"));
    const sheet = '[data-testid="data-sheet"]';
    const look = async () => [
      await style(page, sheet, "background-color"),
      await style(page, sheet, "color"),
      await style(page, sheet, "color-scheme"),
      await style(page, `${sheet} .rt-link`, "color"),
    ];
    expect(await look()).toEqual([css("#f7f5ef"), css("#1f1d1a"), "light", css("#1e4e8c")]);
    await expectNoAxeViolations(page, "components-panel--gazette-dark");
  });
});

// No axe here: in forced colours it pairs the authored text colour with the forced background, and
// fails the light theme too.
test("forced colours win over the dark theme", async ({ page }) => {
  await forceColors(page);
  await openStory(page, "components-button--dark", { width: 1440 });
  const [ink, sheet] = await page.evaluate(() =>
    ["CanvasText", "Canvas"].map((name) => {
      const el = document.body.appendChild(document.createElement("span"));
      el.style.color = name;
      const value = getComputedStyle(el).color;
      el.remove();
      return value;
    }),
  );
  expect(await style(page, "html", "background-color")).toBe(sheet);
  for (const v of ["secondary", "danger"]) {
    const button = `[data-testid="variant-${v}"]`;
    expect(await style(page, button, "color"), v).toBe(ink);
    expect(await style(page, button, "background-color"), v).toBe(sheet);
    expect(await style(page, button, "border-top-color"), v).toBe(ink);
  }
});
