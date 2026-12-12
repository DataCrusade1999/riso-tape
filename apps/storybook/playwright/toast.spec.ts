// Toast (plan 3.11, DESIGN.md 3.9, board B22).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

const IDS = [
  "components-toast--default",
  "components-toast--error-slab",
  "components-toast--error-badge",
  "components-toast--bands",
  "components-toast--bands-error-slab",
  "components-toast--bands-error-badge",
];

for (const id of IDS) {
  test(`${id}: no axe violations`, async ({ page }) => {
    await openStory(page, id, { width: 1440 });
    await expect(page.locator(".rt-toast")).toHaveCount(3);
    // Axe blends partial opacity into its contrast check, so wait for the entrance fade to end.
    await page.locator(".rt-toast").evaluateAll((els) =>
      Promise.all(
        els
          .flatMap((el) => el.getAnimations())
          .filter((a) => (a as CSSAnimation).animationName === "rt-toast-in")
          .map((a) => a.finished.then(
            () => {},
            () => {},
          )),
      ),
    );
    await expectNoAxeViolations(page, id);
  });
}

test("desktop: top right, newest on top, 400px wide", async ({ page }) => {
  await openStory(page, "components-toast--default", { width: 1440 });
  const toasts = page.locator(".rt-toast");
  await expect(toasts).toHaveCount(3);
  await page.waitForTimeout(300);
  const first = await toasts.nth(0).boundingBox();
  const viewport = await page.locator(".rt-toast-viewport").boundingBox();
  expect(Math.round(viewport?.width ?? 0)).toBe(400);
  expect(Math.round((viewport?.x ?? 0) + (viewport?.width ?? 0))).toBe(1440 - 24);
  expect(Math.round(first?.y ?? 0)).toBe(24);
  await expect(toasts.nth(0)).toHaveAttribute("data-kind", "error");
});

test("phone: bottom, full width less 16px each side", async ({ page }) => {
  await openStory(page, "components-toast--default", { width: 390, height: 844 });
  await expect(page.locator(".rt-toast")).toHaveCount(3);
  const viewport = await page.locator(".rt-toast-viewport").boundingBox();
  expect(Math.round(viewport?.x ?? 0)).toBe(16);
  expect(Math.round(viewport?.width ?? 0)).toBe(390 - 32);
  expect(Math.round((viewport?.y ?? 0) + (viewport?.height ?? 0))).toBe(844 - 16);
});

test("Retry turns the same toast into Retrying, then Done", async ({ page }) => {
  await openStory(page, "components-toast--default", { width: 1440 });
  await page.getByRole("button", { name: "Retry" }).click();
  const error = page.locator(".rt-toast").nth(0);
  await expect(error).toHaveAttribute("data-kind", "working");
  await expect(error).toContainText("Retrying");
  await expect(error).toHaveAttribute("data-kind", "done", { timeout: 5000 });
});
