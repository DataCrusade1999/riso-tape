import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The docs pages are MDX, which reads no Markdown tables unless .storybook/main.ts adds them.
const DIR = join(import.meta.dirname, "../stories");
const RULE = /^\|[ :|-]+\|\s*$/;
const pages = readdirSync(DIR)
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => ({ file, tables: readFileSync(join(DIR, file), "utf8").split(/\r?\n/).filter((line) => RULE.test(line)).length }))
  .filter(({ tables }) => tables > 0);

test("there are docs pages with tables to check", () => {
  expect(pages.length).toBeGreaterThan(0);
});

for (const { file, tables } of pages) {
  test(`${file} shows its ${tables} tables as tables`, async ({ page, request }) => {
    const { entries } = (await (await request.get("/index.json")).json()) as { entries: Record<string, { id: string; type: string; importPath: string }> };
    const docs = Object.values(entries).find((entry) => entry.type === "docs" && entry.importPath.endsWith(`/${file}`));
    expect(docs, `${file} is not in Storybook`).toBeDefined();
    await page.goto(`/iframe.html?id=${docs!.id}&viewMode=docs`);
    const content = page.locator(".sbdocs-content");
    await expect(content.locator("h2").first()).toBeVisible();
    await expect(content.locator("p", { hasText: /\|\s*:?-{3}/ })).toHaveCount(0);
    await expect.poll(() => content.locator("table:not(.docblock-argstable)").count()).toBeGreaterThanOrEqual(tables);
  });
}

// Many stories render on one docs page, so a story's own theme must stay on its wrapper (#379).
for (const [toolbar, theme] of [
  ["overprint", null],
  ["gazette", "gazette"],
] as const) {
  test(`every docs page is in the toolbar's theme: ${toolbar}`, async ({ page, request }) => {
    test.setTimeout(180_000);
    const { entries } = (await (await request.get("/index.json")).json()) as { entries: Record<string, { id: string; type: string }> };
    const ids = Object.values(entries).filter((entry) => entry.type === "docs").map((entry) => entry.id);
    expect(ids.length).toBeGreaterThan(20);
    const wrong: string[] = [];
    for (const id of ids) {
      await page.goto(`/iframe.html?id=${id}&viewMode=docs&globals=theme:${toolbar}`);
      await expect(page.locator(".sbdocs-content"), id).toBeVisible({ timeout: 15_000 });
      // Every story on the page has rendered.
      await expect(page.locator(".sb-story:not(:has(.sb-ground))")).toHaveCount(0, { timeout: 15_000 });
      // A page of prose alone has no story to theme it.
      if ((await page.locator(".sb-ground").count()) === 0) continue;
      const html = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
      if (html !== theme) wrong.push(`${id}: ${html}`);
    }
    expect(wrong).toEqual([]);
  });
}

test("a story with its own theme keeps it on a docs page", async ({ page }) => {
  await page.goto("/iframe.html?id=components-panel--docs&viewMode=docs");
  const themed = page.locator('.sb-ground[data-theme="bands"]').first();
  await expect(themed).toBeVisible();
  const fill = (el: Element) => getComputedStyle(el).getPropertyValue("--rt-color-fill-primary");
  expect(await themed.evaluate(fill)).not.toBe(await page.locator("html").evaluate(fill));
});
