// The opt-in dark backgrounds and button looks (#330, #336; DESIGN.md 2.2, 13.6, 14.10).
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";
import { rgb } from "./theme-sweep";

const css = (hex: string) => `rgb(${rgb(hex)})`;
const style = (page: Page, selector: string, property: string) => page.locator(selector).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

const NIGHTS = {
  overprint: { "navy-ink": ["#161b31", "#212845"], "black-card": ["#0f1116", "#1a1d25"], charcoal: ["#1c1b1d", "#29272a"], "deep-blue": ["#062438", "#0b334d"], plum: ["#25142c", "#351e3f"], "electric-ultramarine": ["#040b7a", "#071297"], "orchid-ink": ["#42054f", "#50085f"], "royal-violet": ["#27154d", "#351e66"], "burnt-umber": ["#2e1e16", "#3d281d"], "oxblood-ink": ["#36101b", "#4a1726"], "lacquer-vermilion": ["#4a0806", "#5c0b08"] },
  bands: { ultraviolet: ["#2e0f6b", "#43198f"], berry: ["#4a0d3f", "#661a58"], "violet-blue": ["#1d1670", "#2c2394"], "club-fuchsia": ["#69084e", "#7a0b5b"], "strobe-blue": ["#061aa3", "#0a24c2"], "arcade-cobalt": ["#0e2b5e", "#153b7d"], "abyssal-teal": ["#0a3638", "#0e4548"], "pine-velvet": ["#082a20", "#123a2f"], "acid-chartreuse": ["#293805", "#344607"], "cassette-amber": ["#38240a", "#4d320f"], "carnival-vermilion": ["#631a07", "#782109"], "crimson-vinyl": ["#450d19", "#5e1323"] },
  gazette: { mulberry: ["#4b1240", "#611f54"], "deep-teal": ["#0c3b3a", "#144f4d"], carbon: ["#1f1d1a", "#2e2b27"], "night-lilac": ["#30234f", "#40316a"], "brass-ledger": ["#3b2e08", "#48380a"], "prussian-ledger": ["#152842", "#1e3759"], "mahogany-folio": ["#331d16", "#45281f"], "aubergine-file": ["#28113a", "#391a50"], "carmine-archive": ["#321021", "#451a32"] },
};

for (const [theme, nights] of Object.entries(NIGHTS))
  test(`${theme}'s other dark backgrounds reach the page and its panels, and every word reads`, async ({ page }) => {
    const id = `tokens-night-options--${theme}-backgrounds`;
    await openStory(page, id, { width: 1440 });
    for (const [name, [ground, raised]] of Object.entries(nights)) {
      expect(await style(page, `[data-testid="${name}"]`, "background-color"), name).toBe(css(ground as string));
      expect(await style(page, `[data-testid="${name}"] .rt-panel`, "background-color"), name).toBe(css(raised as string));
    }
    await expectNoAxeViolations(page, id);
  });

test("Gazette's other pages: each reads in the light, and brings its partner in the dark", async ({ page }) => {
  const PAGES = {
    lilac: ["#e6ddf8", "#30234f"],
    citron: ["#ddf272", "#3b2e08"],
    "blueprint-aqua": ["#a3e8f7", "#152842"],
    tangerine: ["#ffd3a3", "#331d16"],
    "orchid-stamp": ["#fbcbff", "#28113a"],
    peony: ["#ffd1e5", "#321021"],
    pistachio: ["#e2f4c9", "#06381b"],
  };
  const id = "tokens-night-options--gazette-pages";
  await openStory(page, id, { width: 1440 });
  for (const [name, [light, dark]] of Object.entries(PAGES)) {
    const section = page.locator(`[data-testid="${name}"]`);
    expect(await style(page, `[data-testid="${name}"]`, "background-color"), name).toBe(css(light as string));
    // Flipped and read in one step, so the light form is back for axe.
    const flipped = await section.evaluate((el) => {
      el.setAttribute("data-scheme", "dark");
      const colour = () => getComputedStyle(el).backgroundColor;
      const paired = colour();
      el.setAttribute("data-rt-night", "carbon");
      const asked = colour();
      el.removeAttribute("data-rt-night");
      el.removeAttribute("data-scheme");
      return [paired, asked];
    });
    expect(flipped, name).toEqual([css(dark as string), css("#1f1d1a")]);
  }
  await expectNoAxeViolations(page, id);
});

test("the other deep and destructive looks", async ({ page }) => {
  await openStory(page, "tokens-night-options--overprint-buttons", { width: 1440 });
  const look = async (name: string, variant: string) => {
    const button = `[data-testid="${name}"] .rt-button[data-variant="${variant}"]`;
    return [await style(page, button, "background-color"), await style(page, button, "color"), await style(page, button, "border-top-color"), (await style(page, button, "box-shadow")).replace(/\) .*/, ")")];
  };
  const [paper, navy, sky, red] = ["#f1f2ee", "#1d2340", "#91c1db", "#f56a76"].map(css);
  expect(await look("data-rt-night-deep deep", "deep")).toEqual([css("#00558a"), paper, sky, sky]);
  expect(await look("data-rt-night-deep sky", "deep")).toEqual([sky, navy, sky, css("#0078bf")]);
  expect(await look("data-rt-night-danger red", "danger")).toEqual([css("#9c2138"), paper, red, red]);
  expect(await look("data-rt-night-danger coral", "danger")).toEqual([red, navy, red, paper]);
  await expectNoAxeViolations(page, "tokens-night-options--overprint-buttons");
});

test("the other ghost looks: dots alone, fill alone, both solid under the pointer", async ({ page }) => {
  await openStory(page, "tokens-night-options--bands-ghosts", { width: 1440 });
  const ghost = (look: string) => `[data-testid="data-rt-night-ghost ${look}"] .rt-button[data-variant="ghost"]`;
  expect(await style(page, ghost("dots"), "background-color")).toBe("rgba(0, 0, 0, 0)");
  expect(await style(page, ghost("dots"), "border-top-color")).toBe(css("#a78bfa"));
  expect(await style(page, ghost("fill"), "background-color")).toBe(css("#5b21b6"));
  expect(await style(page, ghost("fill"), "border-top-color")).toBe("rgba(0, 0, 0, 0)");
  for (const look of ["dots", "fill"]) {
    await page.locator(ghost(look)).hover();
    expect(await style(page, ghost(look), "border-top-style"), look).toBe("solid");
    await expect.poll(() => style(page, ghost(look), "border-top-color"), look).toBe(css("#a78bfa"));
  }
});
