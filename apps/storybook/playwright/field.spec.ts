// TextField and TextArea on the built Storybook (plan batch 3 acceptance).
import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations, openStory, PHONE } from "./helpers";

const STATES = "components-textfield--states";
const RECIPE = "components-textfield--validate-on-blur";

const css = (page: Page, testId: string, prop: string) =>
  page.getByTestId(testId).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe(STATES, () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, STATES, { width: 1280 });
  });

  test("2px navy border at rest, 3px on error, dashed when disabled, solid when read only", async ({ page }) => {
    expect(await css(page, "default", "border-top-width"), `story "${STATES}"`).toBe("2px");
    expect(await css(page, "error", "border-top-width")).toBe("3px");
    expect(await css(page, "disabled", "border-top-style")).toBe("dashed");
    expect(await css(page, "readonly", "border-top-style")).toBe("solid");
  });

  test("focus: 3px ring at a 2px offset and a 4px blue shadow", async ({ page }) => {
    await page.getByTestId("default").focus();
    expect(await css(page, "default", "outline-width"), `story "${STATES}" focus`).toBe("3px");
    expect(await css(page, "default", "outline-offset")).toBe("2px");
    // The shadow transitions in: poll until it settles instead of reading it mid-transition.
    await expect.poll(() => css(page, "default", "box-shadow")).toMatch(/ 4px 4px 0px 0px$/);
  });

  test("44px fields, 18px text, and the scroll margin for the bottom bar", async ({ page }) => {
    const h = await page.getByTestId("default").evaluate((el) => el.getBoundingClientRect().height);
    expect(h, `story "${STATES}" field height`).toBeGreaterThanOrEqual(44);
    expect(await css(page, "default", "font-size")).toBe("18px");
    expect(await css(page, "default", "scroll-margin-bottom")).toBe("80px");
  });

  test("the placeholder never replaces the label", async ({ page }) => {
    const label = await page.getByTestId("helper").evaluate((el) => (el as HTMLInputElement).labels?.[0]?.textContent);
    expect(label, `story "${STATES}"`).toBe("With helper");
  });

  test("error block: 6px left bar, linked by aria-describedby", async ({ page }) => {
    const ids = (await page.getByTestId("error").getAttribute("aria-describedby"))?.split(" ") ?? [];
    const block = page.locator(`[id="${ids.at(-1)}"]`);
    await expect(block).toHaveText("Enter a full address, like name@example.com.");
    expect(await block.evaluate((el) => getComputedStyle(el).borderLeftWidth)).toBe("6px");
  });

  test("axe with colour contrast on", async ({ page }) => {
    await expectNoAxeViolations(page, STATES);
  });
});

test(`${RECIPE}: error only after blur, submit focuses the first invalid field`, async ({ page }) => {
  await openStory(page, RECIPE, { width: 1280 });
  const email = page.getByTestId("email");
  await email.fill("ada");
  await expect(email).not.toHaveAttribute("aria-invalid", "true");
  await email.blur();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await page.getByTestId("submit").click();
  await expect(email).toBeFocused();
  await email.fill("ada@example.com");
  await page.getByTestId("submit").click();
  await expect(page.getByRole("status").filter({ hasText: "Sent." })).toBeVisible();
});

test.describe(`${STATES}: phone`, () => {
  test.use(PHONE);
  test("48px fields and phone attributes", async ({ page }) => {
    await openStory(page, STATES);
    const heights = await page.locator(".rt-field__input").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    for (const h of heights) expect(h, `story "${STATES}" field height on a phone`).toBeGreaterThanOrEqual(48);
    const phone = page.getByTestId("phone");
    await expect(phone).toHaveAttribute("inputmode", "numeric");
    await expect(phone).toHaveAttribute("enterkeyhint", "done");
  });
});
