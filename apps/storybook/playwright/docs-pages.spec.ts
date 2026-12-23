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
