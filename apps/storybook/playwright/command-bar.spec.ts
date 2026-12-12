// CommandBar (plan 3.13, batch 8).
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, openStory } from "./helpers";

test("components-commandbar--default: Ctrl K opens, typing filters, Esc returns focus", async ({ page }) => {
  await openStory(page, "components-commandbar--default", { width: 1280 });
  const button = page.getByRole("button", { name: /Search/ });
  await button.focus();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await expect(page.getByRole("combobox")).toBeFocused();
  // cmdk scores fuzzily: "cert" also matches "Projects" faintly, "certificate" only the TLS tool.
  await page.keyboard.type("certificate");
  await expect(page.getByRole("option")).toHaveCount(1);
  await expectNoAxeViolations(page, "components-commandbar--default");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("components-commandbar--default at 390px: the back button closes it", async ({ page }) => {
  await openStory(page, "components-commandbar--default", { width: 390 });
  await page.getByRole("button", { name: /Search/ }).click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
});

test("components-commandbar--open at 390px: a bottom sheet with the input at the bottom", async ({ page }) => {
  await openStory(page, "components-commandbar--open", { width: 390 });
  const dialog = page.getByRole("dialog");
  const input = page.getByRole("combobox");
  await expect(dialog).toBeVisible();
  const d = await dialog.boundingBox();
  const i = await input.boundingBox();
  expect(d?.width).toBe(390);
  expect((i?.y ?? 0) + (i?.height ?? 0)).toBeGreaterThan((d?.y ?? 0) + (d?.height ?? 0) - 80);
});
