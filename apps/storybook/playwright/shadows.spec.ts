// Hard shadows that depend on where a part sits: on a coloured ground (DESIGN.md 2.11, board B25), and
// under what opens over a Bands page (13.4, board B24). Then a sweep: light Bands paints no Overprint blue.
import { expect, type Page, test } from "@playwright/test";
import { openStory } from "./helpers";
import { paintedInks, rgb, storiesExcept } from "./theme-sweep";

const css = (hex: string) => `rgb(${rgb(hex)})`;
const [BLUE, NAVY, PINK] = ["#0078bf", "#1d2340", "#ff48b0"].map(css) as [string, string, string];

/** The first shadow colour of each part on `ground`: a panel, a tool card, and a panel inside a panel. */
const shadowsOn = (page: Page, ground: string, theme = "") =>
  page.evaluate(
    ([name, own]) => {
      const root = document.body.appendChild(document.createElement("div"));
      root.innerHTML = `<section ${own ? `data-theme="${own}"` : ""} data-rt-ground="${name}"><div class="rt-panel"><div class="rt-panel"></div></div><div class="rt-tool-card"></div></section>`;
      const out = [".rt-panel", ".rt-tool-card", ".rt-panel .rt-panel"].map((s) => getComputedStyle(root.querySelector(s) as Element).boxShadow.replace(/\).*/, ")"));
      root.remove();
      return out;
    },
    [ground, theme] as const,
  );

test("a panel and a card cast the ground's own shadow ink; inside a panel they are on paper again", async ({ page }) => {
  await openStory(page, "components-panel--overprint", { width: 1440 });
  for (const ground of ["paper", "sunk", "wash-blue", "wash-pink", "screen-blue", "screen-pink", "custom-light"]) expect(await shadowsOn(page, ground), ground).toEqual([BLUE, NAVY, BLUE]);
  for (const ground of ["sky", "pink", "blue", "screen-double", "screen-coarse"]) expect(await shadowsOn(page, ground), ground).toEqual([NAVY, NAVY, BLUE]);
  for (const ground of ["overprint", "custom-dark"]) expect(await shadowsOn(page, ground), ground).toEqual([PINK, PINK, BLUE]);
});

test("a ground on the element that starts a theme counts too", async ({ page }) => {
  await openStory(page, "components-panel--overprint", { width: 1440 });
  expect(await shadowsOn(page, "pink", "light")).toEqual([NAVY, NAVY, BLUE]);
});

const LAYERS = `${css("#ff7ac6")} 6px 6px 0px 0px, ${css("#5b21b6")} 12px 12px 0px 0px`;

test("the Bands command bar casts the two panel layers", async ({ page }) => {
  await openStory(page, "components-commandbar--open", { width: 1440, globals: "theme:bands" });
  await expect(page.locator(".rt-command")).toHaveCSS("box-shadow", LAYERS);
});

test("Bands dialogs cast the two panel layers", async ({ page }) => {
  await openStory(page, "components-dialog--bands", { width: 1440 });
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".rt-dialog")).toHaveCSS("box-shadow", LAYERS);
});

const STORIES = storiesExcept([/--(dark|gazette|overprint)/, /-(dark|section)$/, /^examples-/, /^foundations-/, /^tokens-/]);

/** Parts that still print blue in light Bands, until the owner picks their inks (#341). */
const KNOWN = /^\.rt-(chart__(swatch|bar|plot)|table__(th|td|state-row|empty)|skeleton|log__(mark|empty)|field__busy|tracklist__row|tool-card__(header|skeleton)|progress__(track|fill)|empty-state)\b/;

test("the Bands sweep found the stories", () => {
  expect(STORIES.length).toBeGreaterThan(40);
});

for (const id of STORIES)
  test(`${id} in light Bands paints no Overprint blue`, async ({ page }) => {
    await openStory(page, id, { width: 1440, globals: "theme:bands" });
    const painted = await paintedInks(page, { [rgb("#0078bf")]: "Overprint blue" }, "");
    expect(painted.filter((part) => !KNOWN.test(part))).toEqual([]);
  });
