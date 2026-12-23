import { createServer, type Server } from "node:http";
import { statSync } from "node:fs";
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

/** 3D without a graphics card is slow to start, more so with other tests running. */
const SLOW = { timeout: 30_000 };

/** The page's axe violations, without the preview's own. Chromium only: the scan crashes Playwright's Firefox. */
async function axe(page: Page) {
  await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core/axe.min.js") });
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run: (options: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } };
    return (await axe.run({ iframes: false })).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`);
  });
}

test("has no axe violations, with an error showing too", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The rules read the same page in each browser, and the scan crashes Playwright's Firefox");
  await page.goto("/play/");
  await expect(state(page)).toHaveText("It ran without errors.");
  expect(await axe(page)).toEqual([]);
  await runCode(page, "const b = = 2;");
  await expect(state(page)).toContainText("Error on line 1");
  expect(await axe(page)).toEqual([]);
});

test("Tab leaves the editor", async ({ page }) => {
  await page.goto("/play/");
  await page.getByRole("textbox", { name: "example.tsx" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Fit" })).toBeFocused();
});

test("changes theme and scheme without starting the code again", async ({ page }) => {
  await page.goto("/play/");
  await preview(page).getByRole("button", { name: "Pause" }).click();
  const html = preview(page).locator("html");
  await page.getByRole("button", { name: "Dark" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.locator(".site-look__themes > summary").click();
  await page.locator(".site-look__themes label", { hasText: "Bands" }).click();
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
    await expect(state(page)).not.toHaveText("Running", SLOW);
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
  await code.press("ControlOrMeta+a");
  await page.keyboard.insertText("export default () => <h1>Mine</h1>;");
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
  ["a missing package", 'import { chunk } from "lodash";\nexport default () => <p>{chunk.name}</p>;', 'Error on line 1: The editor has no "lodash"'],
] as const) {
  test(`gives the line of ${name}`, async ({ page }) => {
    await runCode(page, code);
    if (name === "an error in a click") await preview(page).getByRole("button", { name: "Go" }).click();
    await expect(state(page)).toContainText(line);
  });
}

/** Types at the end of a line that holds the words. */
async function typeAfter(page: Page, words: string, text: string) {
  const line = page.locator(".cm-line", { hasText: words }).first();
  await line.click();
  await page.keyboard.press("End");
  await page.keyboard.type(text);
}

test("keeps every character of fast typing", async ({ page }) => {
  await page.goto(await linkTo("//\n"));
  const code = page.getByRole("textbox", { name: "example.tsx" });
  await expect(code).toContainText("//");
  const words = "the quick brown fox jumps over the lazy dog ".repeat(6).trim();
  await typeAfter(page, "//", ` ${words}`);
  await expect(code).toContainText(`// ${words}`);
});

test("suggests variables, components and props, and imports what it adds", async ({ page, browserName }) => {
  // The list arrives only after the first word is typed, which has to get suggestions all the same.
  let send = () => {};
  const typed = new Promise<void>((resolve) => (send = resolve));
  await page.route("**/sandbox/kit.json", async (route) => {
    await typed;
    await route.continue();
  });
  await page.goto(await linkTo('import { Button } from "@datacrusade1999/riso-tape/react";\n\nconst gap = "";\nexport default () => (\n  <div>\n  </div>\n);\n'));
  const code = page.getByRole("textbox", { name: "example.tsx" });
  const list = page.getByRole("listbox");
  await expect(code).toContainText("const gap"); // the first example is there before it

  await typeAfter(page, "<div>", " <Pan");
  await expect(list).toHaveCount(0);
  send();
  await expect(list.getByRole("option", { name: "Panel" })).toBeVisible();
  if (browserName === "chromium") expect(await axe(page)).toEqual([]);
  await page.waitForTimeout(100); // it takes no Enter in its first moment, which could be meant for the code
  await page.keyboard.press("Enter");
  await expect(code).toContainText("import { Button, Panel } from");

  await page.keyboard.type(" shad");
  await expect(list.getByRole("option", { name: /^shadow/ })).toBeVisible();
  await page.waitForTimeout(100);
  await page.keyboard.press("Enter");
  // A prop that takes set words asks for one at once.
  await expect(list.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(code).toContainText('<Panel shadow=""');

  await typeAfter(page, "const gap", " // var(--rt-space-1");
  await expect(list.getByRole("option", { name: /--rt-space-16/ })).toBeVisible();
});

test("gives tips from the design rules, and still runs the code", async ({ page, browserName }) => {
  await runCode(page, 'export default () => (\n  <h2 style={{ color: "var(--rt-ink-pink)" }}>Hello</h2>\n);');
  await expect(state(page)).toHaveText("It ran without errors.");
  await expect(page.getByRole("status").getByRole("heading", { name: "1 tip" })).toBeVisible();
  await expect(page.getByText(/Pink never carries text/)).toBeVisible();
  await expect(page.locator(".play-tip-words")).toHaveText('"var(--rt-ink-pink)"');
  if (browserName === "chromium") expect(await axe(page)).toEqual([]);
  await page.getByRole("button", { name: "Line 2" }).click();
  await expect(page.getByRole("textbox", { name: "example.tsx" })).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("export default () => null;");
  await expect(page.getByText(/Pink never carries text/)).toHaveCount(0);
});

test("shows what the code logs, and keeps only so much of it", async ({ page, browserName }) => {
  await runCode(page, 'console.log("drawn", { n: 1 });\nconsole.warn("careful");\nexport default () => <button onClick={() => { for (let i = 0; i < 500; i++) console.log(i); }}>More</button>;');
  await page.getByText("Console, 2 lines").click();
  const lines = page.getByRole("list", { name: "Console" }).getByRole("listitem");
  await expect(lines).toHaveText(['drawn {"n":1}', "Warning: careful"]);
  if (browserName === "chromium") expect(await axe(page)).toEqual([]);
  await preview(page).getByRole("button", { name: "More" }).click();
  await expect(page.getByText("Console, 200 lines")).toBeVisible();
  await expect(page.getByText("Only the first 200 lines are kept.")).toBeVisible();
});

test("stops reading what the code logs once the console is full", async ({ page }) => {
  await runCode(page, 'let read = 0;\nfor (let i = 0; i < 500; i++) console.log({ toJSON: () => ++read });\nexport default () => <output>{read}</output>;');
  await expect(preview(page).getByRole("status")).toHaveText("200");
});

test("typing over everything replaces it, tips and all", async ({ page }) => {
  await page.goto("/play/#example=button");
  const code = page.getByRole("textbox", { name: "example.tsx" });
  await expect(state(page)).toHaveText("It ran without errors.");
  await code.press("ControlOrMeta+a");
  await page.keyboard.insertText('const a = { filter: "blur(2px)" };');
  await code.press("ControlOrMeta+a");
  await expect(page.locator(".play-tip-words")).toBeVisible(); // the tips land while all of it is selected
  await page.keyboard.insertText("const b = 1;");
  await expect(code).toHaveText("const b = 1;");
});

test("loads 3D and the zip code only when they are used, and draws in 3D", async ({ page, browserName }) => {
  // By what the files hold, as a built file's name says nothing: a message from three, and one from fflate.
  const loaded: Promise<string>[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname.endsWith(".js")) loaded.push(response.text().catch(() => ""));
  });
  const has = async (words: string) => (await Promise.all(loaded)).some((text) => text.includes(words));
  const [three, zip] = ["THREE.WebGLRenderer:", "invalid zip data"];

  await page.goto("/play/#example=button");
  await expect(state(page)).toHaveText("It ran without errors.");
  await page.waitForLoadState("networkidle");
  expect([loaded.length > 5, await has(three), await has(zip)]).toEqual([true, false, false]);

  await page.getByRole("button", { name: "Download project" }).click();
  await expect(page.getByText(/^Downloaded\./)).toBeVisible();
  expect([await has(three), await has(zip)]).toEqual([false, true]);

  await page.goto("/play/#example=3d");
  await expect(state(page)).toHaveText("It ran without errors.", SLOW);
  // A device that can't gets the flat cassette: the other browsers may have no WebGL here.
  if (browserName === "chromium") {
    await expect(preview(page).locator("canvas")).toBeVisible(SLOW);
    expect(await has(three)).toBe(true);
  } else await expect(preview(page).locator("canvas:visible, .rt-cassette").first()).toBeVisible();
});

test("keeps the flat version where 3D is not wanted, and never asks for three", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).pathname));
  await page.goto("/play/#example=3d");
  await expect(state(page)).toHaveText("It ran without errors.");
  await expect(preview(page).locator(".rt-cassette")).toBeVisible();
  await page.waitForTimeout(300);
  expect(asked.filter((path) => /\/three\.js/.test(path))).toEqual([]);
});

// CI installs and builds these (scripts/smoke/project.mjs).
for (const example of ["button", "3d"]) {
  test(`downloads the ${example} example as a project`, async ({ page, browserName }) => {
    await page.route("https://registry.npmjs.org/**", (route) => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, json: {} }));
    await page.goto(`/play/#example=${example}`);
    await expect(state(page)).toHaveText("It ran without errors.", SLOW);
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download project" }).click();
    const file = await waiting;
    expect(file.suggestedFilename()).toBe("riso-tape-example.zip");
    await expect(page.getByText(/^Downloaded\./)).toBeVisible();
    const path = `test-results/projects/${browserName}-${example}.zip`;
    await file.saveAs(path);
    expect(statSync(path).size).toBeGreaterThan(1000);
  });
}

test("says when a link was made with an older riso-tape", async ({ page }) => {
  const link = `/play/${await writeLink({ code: "export default () => null;", theme: "overprint", dark: false, version: "0.0.1" })}`;
  await page.goto(link);
  const { version } = await page.evaluate(() => ({ version: /Version (\S+)\. /.exec(document.querySelector("footer")!.textContent!)?.[1] }));
  // A local build doesn't know its version (apps/site/release.json).
  if (version) await expect(page.getByText(`This link was made with riso-tape 0.0.1. The editor runs ${version}`)).toBeVisible();
  else await expect(page.getByText(/This link was made with/)).toHaveCount(0);
});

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
      // With 3D loaded too, which brings code of its own.
      await runCode(page, `import { Mesh } from "three";\nimport { RisoMaterial } from "@datacrusade1999/riso-tape/three";\nconst solid = [Mesh, RisoMaterial];\n${attempt(body.replaceAll("OUTSIDE", address))}`);
      await expect(preview(page).getByRole("status")).toHaveText(wanted);
      await page.waitForTimeout(300);
      expect(reached).toEqual([]);
      expect(new URL(page.url()).pathname).toBe("/play/");
    });
  }

  test("stops three.js from loading a model or a texture from another site", async ({ page }) => {
    await runCode(page, `import { FileLoader, TextureLoader } from "three";\nconst ask = (loader, path) => loader.loadAsync("${address}/" + path).then(() => "loaded", () => "blocked");\nconst out = await Promise.all([ask(new FileLoader(), "model"), ask(new TextureLoader(), "texture")]);\nexport default () => <output>{out.join(" ")}</output>;`);
    await expect(preview(page).getByRole("status")).toHaveText("blocked blocked");
    expect(reached).toEqual([]);
  });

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
