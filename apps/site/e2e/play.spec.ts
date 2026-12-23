import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import { expect, type Page, test } from "@playwright/test";
import { writeLink } from "../play/link";

// The code editor (#354), with the headers Vercel sends (vercel.json, through serve.mjs).
const preview = (page: Page) => page.frameLocator('iframe[title="Your code, running"]');
const state = (page: Page) => page.getByRole("region", { name: "Preview" }).getByRole("status");
const linkTo = async (code: string) => `/play/${await writeLink({ code, theme: "overprint", dark: false })}`;

async function runCode(page: Page, code: string) {
  await page.goto("about:blank");
  await page.goto(await linkTo(code));
  await expect(state(page)).toContainText("Read it, then press Run");
  await page.getByRole("button", { name: "Run", exact: true }).click();
}

test("runs the first example, and the reader's changes to it", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/play/");
  await expect(state(page)).toHaveText("It ran without errors.");
  await preview(page).getByRole("button", { name: "Pause" }).click();
  await expect(preview(page).getByRole("button", { name: "Start" })).toBeVisible();
  // The kit's face and shadow reach the frame.
  const look = await preview(page).getByRole("button").evaluate((b) => [getComputedStyle(b).fontFamily, getComputedStyle(b).boxShadow, document.fonts.size > 0]);
  expect(look[0]).toContain("Bricolage Grotesque");
  expect(look[1]).not.toBe("none");

  const editor = page.getByRole("textbox", { name: "example.tsx" });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText("export default () => <h1>Mine now</h1>;");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(preview(page).getByRole("heading", { name: "Mine now" })).toBeVisible();

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(preview(page).getByRole("button", { name: "Pause" })).toBeVisible();
  await page.screenshot({ path: "test-results/screens/play.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("has no axe violations, with an error showing too", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The rules read the same page in each browser, and the scan crashes Playwright's Firefox");
  await page.goto("/play/");
  await expect(state(page)).toHaveText("It ran without errors.");
  const scan = async () => {
    await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core/axe.min.js") });
    return page.evaluate(async () => {
      const { axe } = window as unknown as { axe: { run: (options: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
      return (await axe.run({ iframes: false })).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`);
    });
  };
  expect(await scan()).toEqual([]);
  await runCode(page, "const b = = 2;");
  await expect(state(page)).toContainText("Error on line 1");
  expect(await scan()).toEqual([]);
});

test("Tab leaves the editor", async ({ page }) => {
  await page.goto("/play/");
  await page.getByRole("textbox", { name: "example.tsx" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Overprint" })).toBeFocused();
});

test("changes theme and scheme without starting the code again", async ({ page }) => {
  await page.goto("/play/");
  await preview(page).getByRole("button", { name: "Pause" }).click();
  const html = preview(page).locator("html");
  await page.getByRole("switch", { name: "Dark" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByRole("radio", { name: "Bands" }).click();
  await expect(html).toHaveAttribute("data-theme", "bands");
  await expect(html).toHaveAttribute("data-scheme", "dark");
  await expect(preview(page).locator("body")).toHaveAttribute("data-rt-ground", "aurora");
  await expect(preview(page).getByRole("button", { name: "Start" })).toBeVisible();
});

for (const width of [390, 1120, 1440, 1920]) {
  test(`fits ${width}px, and draws each preview width inside its box`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/play/");
    await expect(state(page)).toHaveText("It ran without errors.");
    for (const name of ["Fit", "390", "1120", "1440", "1920"]) {
      await page.getByRole("radio", { name, exact: true }).click();
      if (name !== "Fit") await expect.poll(() => preview(page).locator("html").evaluate(() => innerWidth)).toBe(Number(name));
      const [frame, box] = [await page.locator("iframe").boundingBox(), await page.locator(".play-stage").boundingBox()];
      expect(frame!.x, name).toBeGreaterThanOrEqual(box!.x - 1);
      expect(frame!.x + frame!.width, name).toBeLessThanOrEqual(box!.x + box!.width + 1);
      expect(box!.height, name).toBeCloseTo(520, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.getByRole("radio", { name: "1120", exact: true }).click();
    await page.screenshot({ path: `test-results/screens/play-${width}.png`, fullPage: true });
  });
}

test("every example runs", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 }); // the phone's own picker lists every example
  await page.goto("/play/");
  const picker = page.getByRole("combobox", { name: "Example" });
  await expect.poll(() => picker.locator("option").count()).toBeGreaterThan(25);
  const slugs = await picker.locator("option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
  const problems: string[] = [];
  for (const slug of slugs) {
    await picker.selectOption(slug);
    await expect(state(page)).not.toHaveText("Running");
    const line = await state(page).innerText();
    if (line !== "It ran without errors.") problems.push(`${slug}: ${line}`);
  }
  expect(problems).toEqual([]);
});

test("a link shows its code and runs nothing until Run", async ({ page }) => {
  await page.goto(await linkTo("export default () => <h1>From a link</h1>;"));
  await expect(page.getByRole("textbox", { name: "example.tsx" })).toContainText("From a link");
  await expect(state(page)).toHaveText("This code came with the link. Read it, then press Run.");
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(preview(page).getByRole("heading", { name: "From a link" })).toBeVisible();
});

test("the skip link, which changes the address, leaves the reader's code alone", async ({ page }) => {
  await page.goto("/play/");
  const code = page.getByRole("textbox", { name: "example.tsx" });
  await expect(state(page)).toHaveText("It ran without errors.");
  await code.fill("export default () => <h1>Mine</h1>;");
  await page.getByRole("link", { name: "Skip to content" }).press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page.goBack();
  await expect(page).toHaveURL(/play\/$/);
  await expect(code).toHaveText("export default () => <h1>Mine</h1>;");
});

test("Copy link gives a link that opens the same code", async ({ page }) => {
  await page.goto("/play/#example=button");
  await expect(state(page)).toHaveText("It ran without errors.");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText(/It holds this code\./)).toBeVisible();
  const code = await page.getByRole("textbox", { name: "example.tsx" }).innerText();
  await page.reload();
  await expect(state(page)).toContainText("Read it, then press Run");
  expect(await page.getByRole("textbox", { name: "example.tsx" }).innerText()).toBe(code);
});

test("says when a link is damaged", async ({ page }) => {
  await page.goto("/play/#code=nonsense");
  await expect(page.getByText("That link is damaged")).toBeVisible();
  await expect(state(page)).toHaveText("It ran without errors.");
});

for (const [name, code, line] of [
  ["a mistake in the code", "const a = 1;\nconst b = = 2;\nexport default () => null;", "Error on line 2: "],
  ["an error while drawing", "export default () => {\n  const list = undefined as any;\n  return <p>{list.length}</p>;\n};", "Error on line 3: "],
  ["an error in a click", 'export default () => (\n  <button onClick={() => {\n    throw new Error("clicked");\n  }}>Go</button>\n);', "Error on line 3: clicked"],
  ["a missing package", 'import { Mesh } from "three";\nexport default () => <p>{Mesh.name}</p>;', 'Error on line 1: The editor has no "three"'],
] as const) {
  test(`gives the line of ${name}`, async ({ page }) => {
    await runCode(page, code);
    if (name === "an error in a click") await preview(page).getByRole("button", { name: "Go" }).click();
    await expect(state(page)).toContainText(line);
  });
}

test.describe("the seal", () => {
  let outside: Server;
  let address = "";
  let reached: string[] = [];
  test.beforeEach(async () => {
    reached = [];
    outside = createServer((req, res) => {
      reached.push(req.url!);
      res.writeHead(200, { "access-control-allow-origin": "*", "content-type": "text/javascript" }).end("export default 1");
    });
    await new Promise<void>((done) => outside.listen(0, "127.0.0.1", done));
    address = `http://127.0.0.1:${(outside.address() as AddressInfo).port}`;
  });
  test.afterEach(() => void outside.close());

  /** What the attempt gave, printed by the code itself. */
  const attempt = (body: string) => `const out = await (async () => { try { ${body} } catch (e) { return "blocked"; } })();\nexport default () => <output>{String(out)}</output>;`;

  for (const [name, body, wanted] of [
    ["read the editor's page", "return parent.document.title;", "blocked"],
    ["read the site's storage", "return localStorage.length;", "blocked"],
    ["read cookies", "return document.cookie.length;", "blocked"],
    ["fetch a page of the site", 'return (await fetch("/")).status;', "blocked"],
    ["fetch from another site", 'return (await fetch("OUTSIDE/fetch")).status;', "blocked"],
    ["import from another site", 'const from = "OUTSIDE/import.js"; await import(from); return "ran";', "blocked"],
    ["load a picture from another site", 'return await new Promise((done) => { const i = new Image(); i.onload = () => done("loaded"); i.onerror = () => done("blocked"); i.src = "OUTSIDE/picture"; });', "blocked"],
    ["send a beacon", 'navigator.sendBeacon("OUTSIDE/beacon"); return "sent";', /./],
    ["open a window", 'return String(open("OUTSIDE/window"));', /null|blocked/],
    ["move the whole page", 'top.location = "OUTSIDE/top"; return "asked";', /./],
    ["send a form", 'const f = document.createElement("form"); f.action = "OUTSIDE/form"; document.body.append(f); f.submit(); return "asked";', /./],
    ["put another site in a frame", 'const f = document.createElement("iframe"); f.src = "OUTSIDE/frame"; document.body.append(f); return "asked";', /./],
  ] as const) {
    test(`stops code that tries to ${name}`, async ({ page }) => {
      await runCode(page, attempt(body.replaceAll("OUTSIDE", address)));
      await expect(preview(page).getByRole("status")).toHaveText(wanted);
      await page.waitForTimeout(300);
      expect(reached).toEqual([]);
      expect(new URL(page.url()).pathname).toBe("/play/");
    });
  }

  test("stops code that tries to carry data out by moving its own frame", async ({ page }) => {
    await runCode(page, `location.href = "${address}/self?data=1";\nexport default () => null;`);
    await page.waitForTimeout(800);
    expect(reached).toEqual([]);
  });

  test("holds when the sandbox page is opened by itself", async ({ page }) => {
    await page.goto("/sandbox/");
    expect(await page.evaluate(() => [self.origin, (() => { try { return localStorage.length; } catch { return "blocked"; } })()])).toEqual(["null", "blocked"]);
  });

  test("ignores a message that does not come from the frame", async ({ page }) => {
    await page.goto(await linkTo("export default () => null;"));
    await expect(state(page)).toContainText("Read it, then press Run");
    await page.evaluate(() => window.postMessage({ type: "error", message: "forged" }, "*"));
    await page.waitForTimeout(200);
    await expect(state(page)).not.toContainText("forged");
  });
});

for (const [name, code] of [
  ["a loop", "export default () => { while (true) {} };"],
  ["a loop that awaits", "while (true) await null;\nexport default () => null;"],
  ["loops inside loops", "export default () => { for (;;) for (let i = 0; i < 10; i++); };"],
] as const) {
  test(`stops ${name} that never ends, within seconds`, async ({ page }) => {
    await runCode(page, code);
    const start = Date.now();
    await expect(state(page)).toContainText("Stopped: a loop ran for more than a second", { timeout: 8000 });
    expect(Date.now() - start).toBeLessThan(6000);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(state(page)).toContainText("Read it, then press Run");
  });
}
