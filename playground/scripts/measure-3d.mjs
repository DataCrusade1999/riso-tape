// What the 3D costs while it runs (#123; budgets in DESIGN.md 4.1). Needs a real GPU: numbers from
// a software renderer say nothing about a laptop.
//
//   npm run build && npm run preview     in one terminal
//   npm run measure                      in another; --headed to see it
//
// It wraps WebGL and requestAnimationFrame in the page, so the app carries no measuring code.
import { createRequire } from "node:module";

// Playwright is the root workspace's (apps/storybook uses it).
const { chromium } = createRequire(new URL("../../package.json", import.meta.url))("playwright");
const base = process.env.URL ?? "http://localhost:4173";
const SECONDS = 5;
const BUDGET = { calls: 30, triangles: 5000, js: 4, gpu: 8, megabytes: 10 };

function instrument() {
  const m = (window.__m = { frames: [], calls: 0, triangles: 0, biggest: 0, bytes: 0, long: [], gpu: [], renderer: "" });
  new PerformanceObserver((list) => m.long.push(...list.getEntries().map((e) => Math.round(e.duration)))).observe({ entryTypes: ["longtask"] });
  let gl, timer;
  const pending = [];
  const wrap = (name, before) => {
    const original = gl[name].bind(gl);
    gl[name] = (...args) => (before(...args), original(...args));
  };
  const drawn = (n) => {
    m.calls++;
    m.triangles += n / 3;
    m.biggest = Math.max(m.biggest, n / 3);
  };
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest);
    // The gate's probe canvas is never in the page; the scene's is.
    if (type === "webgl2" && context && this.isConnected && !gl) {
      gl = context;
      timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      m.renderer = gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
      wrap("drawElements", (_, n) => drawn(n));
      wrap("drawArrays", (_, __, n) => drawn(n));
      wrap("bufferData", (_, data) => (m.bytes += typeof data === "number" ? data : (data?.byteLength ?? 0)));
      // Every texture here is 8-bit RGBA; a third more for its mipmaps.
      wrap("texStorage2D", (_, levels, __, w, h) => (m.bytes += w * h * 4 * (levels > 1 ? 4 / 3 : 1)));
    }
    return context;
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    raf((time) => {
      const query = timer && gl.createQuery();
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      const [start, calls, triangles] = [performance.now(), m.calls, m.triangles];
      callback(time);
      if (query) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        if (m.calls > calls) pending.push(query);
        else gl.deleteQuery(query);
      }
      if (m.calls > calls) m.frames.push({ time, js: performance.now() - start, calls: m.calls - calls, triangles: m.triangles - triangles });
      while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        const done = pending.shift();
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) m.gpu.push(gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(done);
      }
    });
}

const at = (values, q) => (values.length ? [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * q))] : NaN);
const spread = (values) => `${at(values, 0.5).toFixed(1)} median, ${at(values, 0.95).toFixed(1)} p95`;
let failed = false;
const check = (name, value, budget) => {
  if (value <= budget) return "ok";
  failed = true;
  return `OVER ${name} budget ${budget}`;
};

const browser = await chromium.launch({ channel: "chromium", headless: !process.argv.includes("--headed"), args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] });
for (const name of ["", "bands/", "gazette/"]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();
  await page.addInitScript(instrument);
  await page.goto(`${base}/${name}`);
  await page.waitForSelector('.canvas-layer[data-shown="true"]', { state: "attached", timeout: 20_000 });
  const load = await page.evaluate(() => window.__m.long);
  /** Lets the page run, then returns what it drew. */
  const record = async (seconds) => {
    await page.evaluate(() => Object.assign(window.__m, { frames: [], gpu: [] }));
    await page.waitForTimeout(seconds * 1000);
    return page.evaluate(() => window.__m);
  };
  await page.waitForTimeout(2000);
  console.log(`\n/${name}, 1440 by 900 at 1.5 pixels a CSS pixel`);
  // Each slot in turn, in the middle of the screen.
  for (const slot of await page.locator(".slot").all()) {
    await slot.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(500);
    const m = await record(SECONDS);
    if (!m.frames.length) throw new Error("Nothing was drawn.");
    const gaps = m.frames.slice(1).map((f, i) => f.time - m.frames[i].time);
    const [calls, triangles, js] = [Math.max(...m.frames.map((f) => f.calls)), Math.max(...m.frames.map((f) => f.triangles)), m.frames.map((f) => f.js)];
    console.log(`  ${(await slot.getAttribute("class")).split(" ").at(-1)}: ${(m.frames.length / SECONDS).toFixed(0)} frames a second (${spread(gaps)} ms apart)`);
    console.log(`    JS ms a frame: ${spread(js)}  ${check("JS", at(js, 0.5), BUDGET.js)}`);
    console.log(`    GPU ms a frame: ${m.gpu.length ? `${spread(m.gpu)}  ${check("GPU", at(m.gpu, 0.5), BUDGET.gpu)}` : "no timer on this browser"}`);
    console.log(`    Draw calls: ${calls}  ${check("draw call", calls, BUDGET.calls)}; triangles: ${triangles}, largest mesh ${m.biggest}  ${check("triangle", m.biggest, BUDGET.triangles)}`);
  }
  const m = await page.evaluate(() => window.__m);
  console.log(`  Renderer: ${m.renderer}`);
  console.log(`  Buffers and textures: ${(m.bytes / 1e6).toFixed(1)} MB  ${check("memory", m.bytes / 1e6, BUDGET.megabytes)}. Long tasks until the first 3D frame: ${load.join(", ") || "none"} ms`);
  // Off-screen: room under the page, scrolled into. Then a hidden tab, as the page sees one.
  await page.evaluate(() => {
    document.body.style.paddingBlockEnd = "3000px";
    window.scrollTo(0, document.body.scrollHeight);
  });
  await page.waitForTimeout(1000);
  const away = (await record(2)).frames.length;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1000);
  const back = (await record(1)).frames.length;
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  const hidden = (await record(2)).frames.length;
  console.log(`  Frames drawn in 2 s: off-screen ${away}  ${check("off-screen", away, 0)}; hidden tab ${hidden}  ${check("hidden", hidden, 0)} (back on screen, 1 s: ${back})`);
  await context.close();
}
for (const [device, viewport] of [["Phone", { width: 390, height: 844 }], ["Touch tablet", { width: 1024, height: 1366 }]]) {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const asked = [];
  page.on("request", (r) => /\/(Stage|(Bands|Gazette)?Scene)-/.test(r.url()) && asked.push(r.url()));
  for (const name of ["", "bands/", "gazette/"]) {
    await page.goto(`${base}/${name}`);
    await page.waitForTimeout(2000);
  }
  console.log(`${device}: ${asked.length} requests for 3D code  ${check("request", asked.length, 0)}`);
  await context.close();
}
await browser.close();
process.exitCode = failed ? 1 : 0;
