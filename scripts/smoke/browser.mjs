// Shared browser step for the consumer smokes: start a server, open the page in Chromium
// (Playwright from the repo root install), hand the page to a callback, stop the server.
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

async function waitFor(url, timeoutMs = 60_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not answer within ${timeoutMs / 1000}s`);
}

export async function withPage({ dir, command, args, url, width = 1440 }, fn) {
  // Its own process group, so stopping it also stops the server npm started.
  const windows = process.platform === "win32";
  // A listener already on the port would answer for a stale build: refuse to start.
  const stale = await fetch(url).then(() => true, () => false);
  if (stale) throw new Error(`${url} already answers; stop the process on that port first`);
  const server = spawn(command, args, { cwd: dir, stdio: "inherit", shell: windows, detached: !windows });
  let browser;
  try {
    browser = await chromium.launch();
    await waitFor(url);
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(url);
    return await fn(page);
  } finally {
    await browser?.close();
    if (windows) server.kill();
    else process.kill(-Number(server.pid), "SIGTERM");
    // Return only once the port is free, so a following withPage on it cannot meet this server.
    const end = Date.now() + 15_000;
    while (Date.now() < end && (await fetch(url).then(() => true, () => false))) await new Promise((r) => setTimeout(r, 200));
  }
}

/** Computed style of the element with data-testid=<id>. */
export const styleOf = (page, id, prop) =>
  page.getByTestId(id).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}
