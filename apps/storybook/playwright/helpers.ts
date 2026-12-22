import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** The DESIGN.md 2.10 check widths, phone first. */
export const WIDTHS = [390, 900, 1120, 1280, 1440, 1680, 1920, 2328] as const;

/**
 * The bare story URL: no Storybook manager, so the page's real viewport is the story's. The a11y
 * addon is set to manual: its automatic axe run after each render would overlap
 * expectNoAxeViolations in the same frame ("Axe is already running", #205).
 */
export const storyUrl = (id: string, globals = "") =>
  `/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=a11y.manual:!true${globals ? `;${globals}` : ""}`;

/**
 * Open a story at a viewport width and wait until it has rendered. Every failure message
 * names the story, so a CI log points at the story to open. `globals` sets toolbar globals
 * such as "theme:gazette" (a story's own globals still win).
 */
export async function openStory(
  page: Page,
  id: string,
  { width, height = 900, globals }: { width?: number; height?: number; globals?: string } = {},
) {
  if (width !== undefined) await page.setViewportSize({ width, height });
  const response = await page.goto(storyUrl(id, globals));
  expect(response?.ok(), `story "${id}": iframe.html did not load`).toBe(true);
  await expect(page.locator("body"), `story "${id}" failed to render (Storybook error display)`).not.toHaveClass(/sb-show-errordisplay/);
  await expect(page.locator("#storybook-root > *").first(), `story "${id}" rendered nothing`).toBeVisible();
}

/** prefers-reduced-motion: reduce. Use before openStory. */
export const reduceMotion = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

/** forced-colors: active (Windows high contrast). Use before openStory. */
export const forceColors = (page: Page) => page.emulateMedia({ forcedColors: "active" });

/** A phone: 390px wide, touch, coarse pointer. Pass to test.use() inside a describe block. */
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } as const;

/** True when the media query matches inside the story page. */
export const matches = (page: Page, query: string) => page.evaluate((q) => matchMedia(q).matches, query);

/** Let toasts finish sliding and fading in. Resolves at once when there are none. */
export const settleToasts = (page: Page) =>
  page.locator(".rt-toast").evaluateAll((els) =>
    Promise.all(
      els
        .flatMap((el) => el.getAnimations())
        .filter((a) => (a as CSSAnimation).animationName === "rt-toast-in")
        .map((a) =>
          a.finished.then(
            () => {},
            () => {},
          ),
        ),
    ),
  );

/**
 * axe on the story root with colour contrast on (it is off in jsdom). Page-level rules
 * (one main landmark, a page heading, content in landmarks) are off: a story is a fragment.
 * Pass `include` to scan something else, such as a portaled popup. Toasts are let in first: axe
 * blends partial opacity into its contrast check.
 */
export async function expectNoAxeViolations(page: Page, id: string, include = "#storybook-root") {
  await settleToasts(page);
  const results = await new AxeBuilder({ page })
    .include(include)
    .disableRules(["landmark-one-main", "page-has-heading-one", "region"])
    .analyze();
  const found = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
  expect(found, `axe violations in story "${id}"`).toEqual([]);
}

/** No horizontal scroll at the current width. */
export async function expectNoHorizontalScroll(page: Page, id: string) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, `story "${id}" scrolls sideways at ${client}px`).toBeLessThanOrEqual(client);
}
