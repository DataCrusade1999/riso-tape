// RisoMaterial in a real WebGL context (#162). The vitest project runs in jsdom, which compiles no
// shader, so a GLSL slip or a three update that breaks it would pass there. SwiftShader draws here.
import { expect, test } from "@playwright/test";

const ORIGIN = "http://three.test";
const FILES: Record<string, URL> = {
  "/three.module.js": new URL("../../../node_modules/three/build/three.module.js", import.meta.url),
  "/three.core.js": new URL("../../../node_modules/three/build/three.core.js", import.meta.url),
  "/riso.js": new URL("../../../packages/core/dist/three/index.js", import.meta.url),
  "/riso-material.js": new URL("../../../packages/core/dist/three/riso-material.js", import.meta.url),
  "/support.js": new URL("../../../packages/core/dist/three/support.js", import.meta.url),
};
const PAGE = `<!doctype html><title>RisoMaterial</title>
<script type="importmap">{"imports":{"three":"${ORIGIN}/three.module.js"}}</script>`;

test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] } });

interface Plate {
  ink?: string;
  shade?: string;
  halftone?: boolean;
  multiply?: boolean;
  tone?: number;
}

test("RisoMaterial compiles, and each mode prints the inks it names", async ({ page }) => {
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({ contentType: "text/html", body: PAGE });
    const file = FILES[path];
    return file ? route.fulfill({ path: decodeURIComponent(file.pathname.replace(/^\/(\w:)/, "$1")), contentType: "text/javascript" }) : route.abort();
  });
  await page.goto(`${ORIGIN}/`);

  /** Share of each colour on a 64px canvas with `plates` printed in order on paper. */
  const print = (plates: Plate[]) =>
    page.evaluate(async (plates) => {
      const three = "three";
      const riso = "/riso.js";
      const T = await import(three);
      const { RisoMaterial } = await import(riso);
      const gl = new T.WebGLRenderer({ preserveDrawingBuffer: true });
      const errors: string[] = [];
      gl.debug.onShaderError = (c: WebGLRenderingContext, _p: WebGLProgram, v: WebGLShader, f: WebGLShader) =>
        errors.push(`${c.getShaderInfoLog(v)}${c.getShaderInfoLog(f)}`);
      gl.setSize(64, 64);
      gl.setClearColor("#f1f2ee", 1);
      const scene = new T.Scene();
      plates.forEach((plate, i) => {
        const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new RisoMaterial({ dot: 1, lightDirection: [0, 0, 1], ...plate }));
        mesh.position.z = i / 10;
        mesh.renderOrder = i;
        scene.add(mesh);
      });
      gl.render(scene, new T.OrthographicCamera(-1, 1, 1, -1, -2, 2));
      const px = new Uint8Array(64 * 64 * 4);
      const ctx = gl.getContext();
      ctx.readPixels(0, 0, 64, 64, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
      const share: Record<string, number> = {};
      for (let i = 0; i < px.length; i += 4) {
        const hex = `#${[px[i], px[i + 1], px[i + 2]].map((n) => n!.toString(16).padStart(2, "0")).join("")}`;
        share[hex] = (share[hex] ?? 0) + 1 / 4096;
      }
      gl.dispose();
      return { errors, share };
    }, plates);

  // Solid, facing the light: the default ink and nothing else.
  expect(await print([{}])).toEqual({ errors: [], share: { "#0078bf": 1 } });

  // Solid with a shade: a quarter of the cells take it.
  const shaded = await print([{ ink: "#ff48b0", shade: "#1d2340", tone: 0.25 }]);
  expect(shaded.errors).toEqual([]);
  expect(Object.keys(shaded.share).sort()).toEqual(["#1d2340", "#ff48b0"]);
  expect(shaded.share["#1d2340"]).toBeCloseTo(0.25, 1);

  // Halftone: dots of ink, and paper between them.
  const dots = await print([{ halftone: true, tone: 0.5 }]);
  expect(dots.errors).toEqual([]);
  expect(Object.keys(dots.share).sort()).toEqual(["#0078bf", "#f1f2ee"]);
  expect(dots.share["#0078bf"]).toBeCloseTo(0.5, 1);

  // Multiply: blue over pink is the overprint, and no pixel is either ink alone.
  const over = await print([{ ink: "#ff48b0" }, { ink: "#0078bf", multiply: true }]);
  expect(over.errors).toEqual([]);
  expect(Object.keys(over.share)).toHaveLength(1);
  const [r, g, b] = Object.keys(over.share)[0]!.match(/\w\w/g)!.map((h) => Number.parseInt(h, 16));
  expect(r).toBeLessThan(8);
  expect(Math.abs(g! - (0x48 * 0x78) / 255)).toBeLessThan(20);
  expect(Math.abs(b! - (0xb0 * 0xbf) / 255)).toBeLessThan(20);
});
