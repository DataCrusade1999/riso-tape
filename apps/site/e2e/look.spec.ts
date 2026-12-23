import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import { writeLink } from "../play/link";

// The Dark button (#382), the Theme control on pages without a theme of their own (#386), and every page in dark.
const PAGES = [
  { path: "/", light: null, dark: ["dark", null] },
  { path: "/bands/", light: "bands", dark: ["bands", "dark"] },
  { path: "/gazette/", light: "gazette", dark: ["gazette", "dark"] },
] as const;
const look = (page: Page) => page.evaluate(() => [document.documentElement.getAttribute("data-theme"), document.documentElement.getAttribute("data-scheme")]);
const darkButton = (page: Page) => page.getByRole("banner").getByRole("button", { name: "Dark" });

function problems(page: Page) {
  const found: string[] = [];
  page.on("console", (m) => m.type() === "error" && found.push(m.text()));
  page.on("pageerror", (e) => found.push(String(e)));
  return found;
}

/**
 * Words too faint for what is behind them. axe can't measure words on a gradient, so those have to be in one of the
 * ground's own inks: the package's contrast check holds these against the gradient's hardest point. The unit tests run axe's other rules.
 */
async function contrast(page: Page) {
  if (!(await page.evaluate(() => "axe" in window))) await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core/axe.min.js") });
  return page.evaluate(async () => {
    interface Found {
      nodes: { html: string; target: string[]; any: { data: { messageKey?: string } | null }[] }[];
    }
    const { axe } = window as unknown as { axe: { run: (options: object) => Promise<{ violations: Found[]; incomplete: Found[] }> } };
    const { violations, incomplete } = await axe.run({ runOnly: ["color-contrast"], resultTypes: ["violations", "incomplete"], iframes: false });
    const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => Number.parseInt(hex.trim().slice(i, i + 2), 16)).join(", ")})`;
    const inks = (style: CSSStyleDeclaration) => ["--rt-ground-text", "--rt-ground-link"].map((name) => rgb(style.getPropertyValue(name)));
    const onGradient = incomplete
      .flatMap((v) => v.nodes)
      .filter((n) => n.any[0]?.data?.messageKey === "bgGradient")
      .filter((n) => {
        const style = getComputedStyle(document.querySelector(n.target[0]!)!);
        return !inks(style).includes(style.color);
      });
    return [...violations.flatMap((v) => v.nodes), ...onGradient].map((n) => n.html.slice(0, 200));
  });
}

for (const { path, light, dark } of PAGES) {
  test(`${path} goes dark with the keyboard, stays dark, and reads in both`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors = problems(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    expect(await look(page)).toEqual([light, null]);
    await expect(darkButton(page)).toHaveAttribute("aria-pressed", "false");
    expect(await contrast(page)).toEqual([]);

    await darkButton(page).focus();
    await page.keyboard.press("Space");
    await expect(darkButton(page)).toHaveAttribute("aria-pressed", "true");
    expect(await look(page)).toEqual([...dark]);
    expect(await contrast(page)).toEqual([]);

    // After a reload it is dark before React starts, and the button knows.
    await page.reload();
    expect(await look(page)).toEqual([...dark]);
    await expect(darkButton(page)).toHaveAttribute("aria-pressed", "true");
    for (const width of [390, 1120, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
      await page.screenshot({ path: `test-results/screens/${light ?? "overprint"}-dark-${width}.png`, fullPage: true });
    }
    expect(errors).toEqual([]);
  });
}

test("Theme and Dark change the docs page you are on, and follow you", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = problems(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/docs/button/");
  for (const name of ["Overprint", "Bands", "Gazette"]) {
    await page.getByRole("banner").getByRole("radio", { name }).click();
    expect(await contrast(page), name).toEqual([]);
    await darkButton(page).click();
    expect(await contrast(page), `${name}, dark`).toEqual([]);
    await page.screenshot({ path: `test-results/screens/docs-${name.toLowerCase()}-dark.png` });
    await darkButton(page).click();
  }
  expect(page.url()).toContain("/docs/button/");
  await darkButton(page).click();
  await page.goto("/docs/colour/");
  expect(await look(page)).toEqual(["gazette", "dark"]);
  await expect(page.getByRole("radio", { name: "Gazette" })).toBeChecked();
  // A theme's page keeps its own theme, and takes only the dark.
  await page.goto("/bands/");
  expect(await look(page)).toEqual(["bands", "dark"]);
  expect(errors).toEqual([]);
});

test("the editor has one Theme control, for the page and the preview; a link's look is not remembered", async ({ page }) => {
  await page.goto(`/play/${await writeLink({ code: "export default () => <h1>Hi</h1>;", theme: "gazette", dark: true })}`);
  await expect(page.getByRole("radiogroup", { name: "Theme" })).toHaveCount(1);
  await expect(page.getByRole("radio", { name: "Gazette" })).toBeChecked();
  expect(await look(page)).toEqual(["gazette", "dark"]);
  await page.goto("/docs/");
  expect(await look(page)).toEqual([null, null]);
});

test("a page is light and whole in a browser that stores nothing", async ({ page }) => {
  const errors = problems(page);
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("no", "SecurityError"); } }));
  await page.goto("/docs/");
  expect(await look(page)).toEqual([null, null]);
  await darkButton(page).click();
  expect(await look(page)).toEqual(["dark", null]);
  expect(errors).toEqual([]);
});

// Board W8m (#387): two rows, a finger's room for each target, and the whole command.
for (const width of [320, 390]) {
  for (const path of ["/", "/bands/", "/gazette/", "/docs/", "/play/"]) {
    test(`${path} has a two-row header at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      const header = page.getByRole("banner");
      expect((await header.boundingBox())!.height).toBeLessThanOrEqual(130);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for (const target of await header.locator("a:not(.rt-site-header__wordmark), button").filter({ visible: true }).all()) {
        const box = (await target.boundingBox())!;
        expect(box.height, await target.innerText()).toBeGreaterThanOrEqual(48);
        expect(await target.evaluate((el) => el.scrollWidth <= el.clientWidth), `${await target.innerText()} is not clipped`).toBe(true);
      }
      if (path.startsWith("/docs") || path === "/play/") return;
      const command = page.getByRole("region", { name: "riso-tape" }).getByText("npm install @datacrusade1999/riso-tape");
      expect(await command.evaluate((el) => el.parentElement!.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
    });
  }
}

test("every background in the docs can be picked, and what is on it reads (#378)", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = problems(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/themes/");
  const picker = page.locator(".docs-pick");
  for (const theme of ["Overprint", "Bands", "Gazette"]) {
    await picker.getByRole("radio", { name: theme, exact: true }).click();
    for (const scheme of ["Light", "Dark"]) {
      await picker.getByRole("radio", { name: scheme, exact: true }).click();
      const papers = picker.getByRole("group", { name: "Background" }).getByRole("radio");
      const colours = new Set<string>();
      for (let i = 0; i < (await papers.count()); i++) {
        await papers.nth(i).check();
        const sample = page.locator(".docs-shown > .docs-sample");
        colours.add(await sample.evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(el).backgroundImage}`));
        expect(await contrast(page), `${theme}, ${scheme}, background ${i + 1}`).toEqual([]);
      }
      expect(colours.size, `${theme}, ${scheme}: each background is its own`).toBe(await papers.count());
    }
  }
  expect(errors).toEqual([]);
});
