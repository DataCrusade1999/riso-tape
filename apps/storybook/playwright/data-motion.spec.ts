// Chart motion (DESIGN.md 14.6, #264): marks build once and tween only under Gazette; Overprint
// and reduced motion (the media query or the data-reduce-motion switch) show the final state.
import { expect, type Page, test } from "@playwright/test";
import { openStory, reduceMotion } from "./helpers";

const motion = (page: Page) =>
  page.locator("[data-rt-motion]").evaluateAll((els) =>
    els.map((e) => {
      const cs = getComputedStyle(e);
      return { kind: e.getAttribute("data-rt-motion"), animation: cs.animationName, transition: cs.transitionDuration };
    }),
  );

const KEYFRAMES = { "grow-x": "rt-data-grow-x", fill: "rt-data-fill", draw: "rt-data-draw" } as Record<string, string>;

test("foundations-data-motion--gazette: bars grow, units fill and the line draws; marks tween", async ({ page }) => {
  await openStory(page, "foundations-data-motion--gazette", { width: 1280 });
  await expect(page.getByTestId("chart")).toHaveAttribute("data-rt-build", "run");
  const marks = await motion(page);
  expect(marks.length).toBeGreaterThan(40);
  for (const m of marks) {
    expect(m.animation, m.kind!).toBe(KEYFRAMES[m.kind!]);
    expect(m.transition.split(", ")[0], m.kind!).toBe("0.4s");
  }
  // A change of data moves the bars to their new widths, with the numbers already in the HTML.
  await page.getByRole("button", { name: "Show year two" }).click();
  await expect(page.getByText("Share of seats, Year two")).toBeVisible();
  await expect(page.getByTestId("bar-0")).toHaveAttribute("style", /inline-size: 44%/);
});

test("foundations-data-motion--overprint: nothing moves outside Gazette", async ({ page }) => {
  await openStory(page, "foundations-data-motion--overprint", { width: 1280 });
  for (const m of await motion(page)) expect(m, m.kind!).toMatchObject({ animation: "none", transition: "0s" });
});

test("foundations-data-motion--gazette: reduced motion shows the final state at once", async ({ page }) => {
  await reduceMotion(page);
  await openStory(page, "foundations-data-motion--gazette", { width: 1280 });
  for (const m of await motion(page)) expect(m, m.kind!).toMatchObject({ animation: "none", transition: "0s" });
  const bar = await page.getByTestId("bar-0").evaluate((e) => ({ transform: getComputedStyle(e).transform, width: e.getBoundingClientRect().width }));
  expect(bar.transform).toBe("none");
  expect(bar.width).toBeGreaterThan(0);
});

test("foundations-data-motion--gazette: the data-reduce-motion switch turns it off too", async ({ page }) => {
  await openStory(page, "foundations-data-motion--gazette", { width: 1280, globals: "motion:reduce" });
  for (const m of await motion(page)) expect(m, m.kind!).toMatchObject({ animation: "none", transition: "0s" });
});

test("foundations-data-motion--gazette: a chart the reader never scrolled to still prints", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await openStory(page, "foundations-data-motion--gazette", { width: 1280 });
  await page.getByTestId("chart").evaluate((e) => e.setAttribute("data-rt-build", "wait"));
  const looks = await page.locator("[data-rt-motion]").evaluateAll((els) => els.map((e) => getComputedStyle(e)).map((cs) => `${cs.transform} ${cs.opacity} ${cs.clipPath}`));
  expect([...new Set(looks)]).toEqual(["none 1 none"]);
});

test("foundations-data-motion--gazette: printing does not play a finished build again", async ({ page }) => {
  await openStory(page, "foundations-data-motion--gazette", { width: 1280 });
  const playing = () => page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.animationName.startsWith("rt-data")).length);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-rt-build", "run");
  await expect.poll(playing).toBe(0);
  await page.emulateMedia({ media: "print" });
  expect(await playing()).toBe(0);
  await page.emulateMedia({ media: "screen" });
  expect(await playing()).toBe(0);
});
