// Button and Link on the built Storybook (plan batch 2 acceptance): lift, shadow, press, focus
// ring, disabled focus, width hold, targets, reduced motion, phone width and axe with contrast.
import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations, openStory, PHONE, reduceMotion } from "./helpers";

const STATES = "components-button--states";
const WIDTH = "components-button--width-hold";
const LINK = "components-link--states";

const css = (page: Page, testId: string, prop: string) =>
  page.getByTestId(testId).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

// Reduced motion makes the transitions instant, so the end state can be read at once; the
// offsets are the same with or without it (DESIGN.md 2.8).
test.describe(`${STATES}: hover, press and focus`, () => {
  test.beforeEach(async ({ page }) => {
    await reduceMotion(page);
    await openStory(page, STATES, { width: 1280 });
  });

  for (const variant of ["primary", "secondary", "deep", "danger", "quiet-danger"]) {
    test(`${variant}: rest 4px shadow, hover lifts 2px with a 6px shadow, press moves 4px with none`, async ({ page }) => {
      const id = `variant-${variant}`;
      expect(await css(page, id, "box-shadow"), `story "${STATES}" ${id} rest`).toMatch(/ 4px 4px 0px 0px$/);
      await page.getByTestId(id).hover();
      expect(await css(page, id, "transform"), `story "${STATES}" ${id} hover`).toBe("matrix(1, 0, 0, 1, -2, -2)");
      expect(await css(page, id, "box-shadow"), `story "${STATES}" ${id} hover`).toMatch(/ 6px 6px 0px 0px$/);
      await page.mouse.down();
      expect(await css(page, id, "transform"), `story "${STATES}" ${id} press`).toBe("matrix(1, 0, 0, 1, 4, 4)");
      expect(await css(page, id, "box-shadow"), `story "${STATES}" ${id} press`).toBe("none");
      await page.mouse.up();
    });
  }

  test("ghost: no shadow or movement; the three hover looks", async ({ page }) => {
    await page.getByTestId("variant-ghost").hover();
    expect(await css(page, "variant-ghost", "transform")).toBe("none");
    expect(await css(page, "variant-ghost", "box-shadow")).toBe("none");
    await page.getByTestId("ghost-border").hover();
    expect(await css(page, "ghost-border", "border-top-style"), `story "${STATES}" ghost border`).toBe("dotted");
    await page.getByTestId("ghost-fill").hover();
    expect(await css(page, "ghost-fill", "border-top-style")).toBe("solid");
    expect(await css(page, "ghost-fill", "background-color"), `story "${STATES}" ghost fill`).not.toBe("rgba(0, 0, 0, 0)");
    await page.getByTestId("ghost-underline").hover();
    expect(await css(page, "ghost-underline", "text-decoration-line"), `story "${STATES}" ghost underline`).toBe("underline");
    expect(await css(page, "ghost-underline", "text-decoration-thickness")).toBe("3px");
  });

  test("focus-visible: a 3px ring at a 4px offset", async ({ page }) => {
    await page.getByTestId("variant-primary").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    expect(await css(page, "variant-primary", "outline-width"), `story "${STATES}" focus ring`).toBe("3px");
    expect(await css(page, "variant-primary", "outline-style")).toBe("solid");
    expect(await css(page, "variant-primary", "outline-offset")).toBe("4px");
  });

  test("aria-disabled: focusable, dashed, no shadow, no lift on hover", async ({ page }) => {
    const button = page.getByTestId("disabled-reason");
    await button.focus();
    expect(await button.evaluate((el) => el === document.activeElement), `story "${STATES}" disabled focus`).toBe(true);
    expect(await css(page, "disabled-reason", "border-top-style")).toBe("dashed");
    expect(await css(page, "disabled-reason", "box-shadow")).toBe("none");
    await button.hover();
    expect(await css(page, "disabled-reason", "transform")).toBe("none");
  });

  test("disabledReason sits under its button inside a flex row", async ({ page }) => {
    const button = await page.getByTestId("disabled-reason").boundingBox();
    const reason = await page.getByText("Fill in the address first").boundingBox();
    expect(reason!.y, `story "${STATES}" reason beside the button`).toBeGreaterThanOrEqual(button!.y + button!.height);
    expect(Math.abs(reason!.x - button!.x)).toBeLessThan(1);
  });

  test("reduced motion: transitions are 0s and loaders are still", async ({ page }) => {
    expect(await css(page, "variant-primary", "transition-duration"), `story "${STATES}"`).toMatch(/^0s(, 0s)*$/);
    for (const id of ["loading-bar", "loading-steps", "loading-reels"]) {
      const running = await page.getByTestId(id).evaluate((el) => el.getAnimations({ subtree: true }).length);
      expect(running, `story "${STATES}" ${id} animates under reduced motion`).toBe(0);
    }
  });
});

test(`${STATES}: loaders run with full motion`, async ({ page }) => {
  await openStory(page, STATES, { width: 1280 });
  for (const id of ["loading-bar", "loading-steps", "loading-reels"]) {
    const running = await page.getByTestId(id).evaluate((el) => el.getAnimations({ subtree: true }).length);
    expect(running, `story "${STATES}" ${id} has no animation`).toBeGreaterThan(0);
  }
  expect(await css(page, "variant-primary", "transition-duration")).toContain("0.11s");
});

test(`${STATES}: 44px targets on desktop`, async ({ page }) => {
  await openStory(page, STATES, { width: 1280 });
  const heights = await page.locator(".rt-button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  for (const h of heights) expect(h, `story "${STATES}" button height`).toBeGreaterThanOrEqual(44);
});

test(`${WIDTH}: loading keeps the same width with each loader`, async ({ page }) => {
  await openStory(page, WIDTH, { width: 1280 });
  const width = (id: string) => page.getByTestId(id).evaluate((el) => el.getBoundingClientRect().width);
  for (const [idle, busy] of [["idle", "busy"], ["idle-steps", "busy-steps"], ["idle-reels", "busy-reels"]]) {
    expect(await width(busy), `story "${WIDTH}" ${busy} width changed while loading`).toBe(await width(idle));
  }
});

test.describe(`${STATES}: phone`, () => {
  test.use(PHONE);
  test("48px targets and a full-width lone action", async ({ page }) => {
    await openStory(page, STATES);
    const heights = await page.locator(".rt-button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    for (const h of heights) expect(h, `story "${STATES}" button height on a phone`).toBeGreaterThanOrEqual(48);
    const { button, parent } = await page.getByTestId("full-phone").evaluate((el) => ({
      button: el.getBoundingClientRect().width,
      // The button's own wrapper is display: contents (no box); measure the box it lays out in.
      parent: (getComputedStyle(el.parentElement!).display === "contents" ? el.parentElement!.parentElement! : el.parentElement!).getBoundingClientRect().width,
    }));
    expect(button, `story "${STATES}" full-width button`).toBe(parent);
  });
});

test(`${STATES}: axe with colour contrast on`, async ({ page }) => {
  await openStory(page, STATES, { width: 1280 });
  await expectNoAxeViolations(page, STATES);
});

test.describe(`${LINK}`, () => {
  test("3px underline at 4px offset, 6px in nav; the current item is 800 with a 5px underline", async ({ page }) => {
    await openStory(page, LINK, { width: 1280 });
    expect(await css(page, "standalone", "text-decoration-thickness"), `story "${LINK}"`).toBe("3px");
    expect(await css(page, "standalone", "text-underline-offset")).toBe("4px");
    expect(await css(page, "current", "text-underline-offset")).toBe("6px");
    expect(await css(page, "current", "font-weight")).toBe("800");
    expect(await css(page, "current", "text-decoration-thickness")).toBe("5px");
  });

  test("hover turns the ink navy and the underline pink", async ({ page }) => {
    await reduceMotion(page);
    await openStory(page, LINK, { width: 1280 });
    const before = await css(page, "standalone", "color");
    await page.getByTestId("standalone").hover();
    expect(await css(page, "standalone", "color"), `story "${LINK}" hover colour`).not.toBe(before);
    expect(await css(page, "standalone", "text-decoration-color"), `story "${LINK}" hover underline`).toBe("rgb(255, 72, 176)");
  });

  test("standalone links are 44px high, inline links are not", async ({ page }) => {
    await openStory(page, LINK, { width: 1280 });
    const standalone = await page.getByTestId("standalone").evaluate((el) => el.getBoundingClientRect().height);
    expect(standalone, `story "${LINK}" standalone height`).toBeGreaterThanOrEqual(44);
    const inline = await page.getByTestId("inline").evaluate((el) => el.getBoundingClientRect().height);
    expect(inline, `story "${LINK}" inline height`).toBeLessThan(44);
  });

  test("axe with colour contrast on", async ({ page }) => {
    await openStory(page, LINK, { width: 1280 });
    await expectNoAxeViolations(page, LINK);
  });
});
