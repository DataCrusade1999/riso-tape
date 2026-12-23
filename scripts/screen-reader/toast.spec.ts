import { expect, type Page } from "@playwright/test";
import { type Reader, test } from "./reader";

const toast = (page: Page, kind: string) => page.locator(`.rt-toast[data-kind="${kind}"]`);
/** Long enough for the reader to finish, and for a second announcement to show up if there is one. */
const listen = (page: Page) => page.waitForTimeout(3500);
const times = (said: string[], words: RegExp) => said.filter((phrase) => words.test(phrase)).length;

/** Tab to a button, as a person would. A reader can start on the first button, so Tab passes it: then one step back. */
async function tabTo(page: Page, reader: Reader, name: string) {
  for (const keys of ["Tab", "Shift+Tab", "Tab", "Tab", "Tab", "Tab"]) {
    await reader.press(keys);
    await page.waitForTimeout(700);
    if ((await page.evaluate(() => document.activeElement?.textContent)) === name) return;
  }
  throw new Error(`Tab never reached ${name}. Said on the way: ${JSON.stringify(reader.heard())}`);
}

/** F8 to the toasts, then to a button in them. */
async function reach(page: Page, reader: Reader, name: string) {
  await reader.press("F8");
  await page.waitForTimeout(1000);
  await tabTo(page, reader, name);
}

async function start(page: Page, reader: Reader, name: string) {
  await tabTo(page, reader, name);
  reader.heard();
  await reader.press("Enter");
}

test("Working and Done are each announced once, and Undo can be reached", async ({ page, reader }) => {
  await start(page, reader, "Save");
  await expect(toast(page, "done")).toBeVisible();
  await listen(page);
  const said = reader.heard();
  expect(times(said, /Saving the loop/)).toBe(1);
  expect(times(said, /Loop saved/)).toBe(1);

  await reach(page, reader, "Undo");
  const way = reader.heard();
  expect(times(way, /Notifications/)).toBeGreaterThan(0);
  expect(times(way, /Undo/)).toBeGreaterThan(0);
  await reader.press("Enter");
  await listen(page);
  expect(times(reader.heard(), /Undone/)).toBeGreaterThan(0);
});

test("two that come at almost the same time are both announced", async ({ page, reader }) => {
  await tabTo(page, reader, "Save");
  reader.heard();
  await page.evaluate(() => {
    const save = document.activeElement as HTMLElement;
    save.click();
    setTimeout(() => save.click(), 100);
  });
  await expect(toast(page, "done")).toHaveCount(2);
  await listen(page);
  expect(times(reader.heard(), /Loop saved/)).toBe(2);
});

test("the error is announced, and Retry goes on to Working and Done without losing the focus", async ({ page, reader }) => {
  await start(page, reader, "Save, and fail");
  await expect(toast(page, "error")).toBeVisible();
  await listen(page);
  expect(times(reader.heard(), /Couldn.t save the loop/)).toBe(1);

  await reach(page, reader, "Retry");
  expect(times(reader.heard(), /Retry/)).toBeGreaterThan(0);
  await reader.press("Enter");
  await expect(toast(page, "working")).toBeFocused();
  await expect(toast(page, "done")).toBeVisible();
  await listen(page);
  const said = reader.heard();
  expect(times(said, /Retrying/)).toBeGreaterThan(0);
  expect(times(said, /Loop saved/)).toBeGreaterThan(0);
  await expect(toast(page, "done")).toBeFocused();
});
