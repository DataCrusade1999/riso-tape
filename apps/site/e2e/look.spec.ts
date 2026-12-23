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
const themeButton = (page: Page) => page.locator(".site-look__themes > summary");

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
  await themeButton(page).click();
  for (const name of ["Overprint", "Bands", "Gazette"]) {
    await page.getByRole("banner").locator("label", { hasText: name }).click();
    await expect(themeButton(page)).toHaveText(`Theme: ${name}`, { useInnerText: true });
    expect(await contrast(page), name).toEqual([]);
    await darkButton(page).click();
    expect(await contrast(page), `${name}, dark`).toEqual([]);
    await page.screenshot({ path: `test-results/screens/docs-${name.toLowerCase()}-dark.png` });
    await darkButton(page).click();
    await themeButton(page).click();
  }
  expect(page.url()).toContain("/docs/button/");
  await darkButton(page).click();
  await page.goto("/docs/colour/");
  expect(await look(page)).toEqual(["gazette", "dark"]);
  await expect(themeButton(page)).toHaveText("Theme: Gazette", { useInnerText: true });
  // A theme's page keeps its own theme, and takes only the dark.
  await page.goto("/bands/");
  expect(await look(page)).toEqual(["bands", "dark"]);
  expect(errors).toEqual([]);
});

test("the editor has one Theme control, for the page and the preview; a link's look is not remembered", async ({ page }) => {
  await page.goto(`/play/${await writeLink({ code: "export default () => <h1>Hi</h1>;", theme: "gazette", dark: true })}`);
  await themeButton(page).click();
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

test("the theme stays from page to page until the reader changes it (#426)", async ({ page }) => {
  await page.goto("/");
  await themeButton(page).click();
  await page.getByRole("navigation", { name: "Theme" }).getByRole("link", { name: "Bands" }).click();
  await page.waitForURL("**/bands/");
  for (const [name, address] of [["Editor", "**/play/"], ["Docs", "**/docs/"]] as const) {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name }).click();
    await page.waitForURL(address);
    expect(await look(page), name).toEqual(["bands", null]);
  }
  await page.getByRole("banner").getByRole("link", { name: "riso-tape" }).click();
  await page.waitForURL("**/bands/");
});

// What the server sent, dressed by the script before the first paint, against the page once React runs it.
for (const width of [390, 1440]) {
  test(`the header doesn't change when the scripts start, at ${width}px (#426)`, async ({ browser }) => {
    test.setTimeout(120_000);
    for (const theme of ["overprint", "bands", "gazette"]) {
      for (const dark of ["0", "1"]) {
        const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
        await context.addInitScript(([t, d]) => (localStorage.setItem("site-theme", t!), localStorage.setItem("site-dark", d!)), [theme, dark]);
        const shots: Buffer[] = [];
        for (const scripts of [false, true]) {
          const page = await context.newPage();
          if (!scripts) await page.route("**/_next/**/*.js", (route) => route.abort());
          await page.goto("/play/");
          await page.evaluate(() => document.fonts.ready);
          if (scripts) await expect(page.getByRole("switch", { name: "Dark", includeHidden: true })).toHaveAttribute("aria-checked", String(dark === "1"));
          if (scripts) await expect.poll(() => page.locator(".site-header").evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber")))).toBe(true);
          shots.push(await page.getByRole("banner").screenshot({ path: `test-results/screens/start-${theme}-${dark}-${width}-${scripts}.png` }));
          await page.close();
        }
        expect(shots[0]!.equals(shots[1]!), `${theme}, dark ${dark}`).toBe(true);
        await context.close();
      }
    }
  });
}

test("the theme menu works with the keyboard, and gets out of the way (#422)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/docs/");
  const menu = page.locator(".site-look__themes > .rt-menu__list");
  await themeButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  expect(await look(page)).toEqual(["bands", null]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(themeButton(page)).toBeFocused();
  await themeButton(page).click();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(menu).toBeHidden();
});

test("the theme menu leads to the other themes without JavaScript", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/");
  await themeButton(page).click();
  await page.getByRole("navigation", { name: "Theme" }).getByRole("link", { name: "Gazette" }).click();
  await page.waitForURL("**/gazette/");
  await page.close();
});

test("the header stays while the page scrolls, and nothing it leads to is under it (#422)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, path] of [[1440, "/bands/"], [1440, "/docs/themes/"], [390, "/gazette/"]] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, 1200));
    const header = page.getByRole("banner");
    await expect.poll(async () => (await header.boundingBox())!.y, path).toBe(0);
    // Solid: what passes behind it can't be seen through it.
    expect(await header.evaluate((el) => getComputedStyle(el).backgroundColor), path).toMatch(/^rgb\(/);
    await page.screenshot({ path: `test-results/screens/stuck${path.replaceAll("/", "-")}${width}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 844 });
  // In Gazette, whose fewer backgrounds make the page shorter once the scripts run (#426).
  await page.goto("/docs/themes/#grounds");
  await expect(page.locator(".docs-pick").getByRole("radio", { name: "Gazette" })).toBeChecked();
  const bottom = (await page.getByRole("banner").boundingBox())!.height;
  await expect.poll(async () => (await page.getByRole("heading", { name: "Grounds", exact: true }).boundingBox())!.y).toBeGreaterThanOrEqual(bottom);
  expect((await page.getByRole("heading", { name: "Grounds", exact: true }).boundingBox())!.y).toBeLessThan(bottom + 80);
  expect((await page.locator(".docs-menu__wide").boundingBox())!.y).toBeGreaterThanOrEqual(bottom - 1);
  // A phone on its side needs its height for the page.
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/docs/themes/");
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(page.getByRole("banner")).not.toBeInViewport();
});

for (const width of [1120, 1440, 1920]) {
  test(`the links stand in the middle of the header at ${width}px (#422)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/bands/", "/gazette/", "/docs/"]) {
      await page.goto(path);
      const middle = await page.getByRole("navigation", { name: "Primary" }).evaluate((el) => (el.getBoundingClientRect().left + el.getBoundingClientRect().right) / 2);
      expect(Math.abs(middle - (await page.evaluate(() => document.documentElement.clientWidth / 2))), path).toBeLessThan(2);
    }
  });
}

// Board B34 (#422; before it W8m, #387): one row (two at 320px), a finger's room for each target, and the whole command.
for (const width of [320, 360, 390]) {
  for (const path of ["/", "/bands/", "/gazette/", "/docs/", "/play/"]) {
    test(`${path} has a whole header at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      const header = page.getByRole("banner");
      expect((await header.boundingBox())!.height).toBeLessThanOrEqual(width === 320 ? 120 : 70);
      await themeButton(page).click();
      const menu = (await page.locator(".site-look__themes > .rt-menu__list").boundingBox())!;
      expect(menu.x).toBeGreaterThanOrEqual(0);
      expect(menu.x + menu.width).toBeLessThanOrEqual(width);
      await expect(page.getByRole("switch", { name: "Dark" })).toBeVisible();
      await page.screenshot({ path: `test-results/screens/phone${path.replaceAll("/", "-")}${width}.png` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for (const target of await header.locator("a:not(.rt-site-header__wordmark), button:not([role=switch]), summary, label.rt-menu__item").filter({ visible: true }).all()) {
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
