import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, test } from "vitest";
import { checkThreeDist } from "../scripts/check-three-dist.mjs";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
let tmp;
afterEach(() => tmp && rmSync(tmp, { recursive: true, force: true }));

function fakeDist(files) {
  tmp = mkdtempSync(join(tmpdir(), "rt-three-"));
  for (const [path, code] of Object.entries(files)) {
    mkdirSync(join(tmp, path, ".."), { recursive: true });
    writeFileSync(join(tmp, path), code);
  }
  return tmp;
}

const threeOk = {
  "three/index.js": 'export * from "./riso-material.js";\n',
  "three/riso-material.js": 'import { ShaderMaterial } from "three";\n',
  "three/support.js": "export function canRender3D() { return false; }\n",
};

test("the built dist passes", () => {
  expect(checkThreeDist(dist)).toEqual([]);
});

test("three imported outside dist/three fails", () => {
  const d = fakeDist({ ...threeOk, "react/index.js": 'import { Color } from "three";\n', "tokens.js": 'const m = import("three/addons/x.js");\n' });
  expect(checkThreeDist(d)).toEqual([
    "dist/react/index.js imports three; only dist/three may",
    "dist/tokens.js imports three; only dist/three may",
  ]);
});

test("a support entry that imports anything fails", () => {
  const d = fakeDist({ ...threeOk, "three/support.js": 'import { x } from "./riso-material.js";\n' });
  expect(checkThreeDist(d)).toEqual(["dist/three/support.js imports a module; the capability gate must stand alone"]);
});

test("a missing entry fails", () => {
  const { "three/support.js": _, ...rest } = threeOk;
  expect(checkThreeDist(fakeDist(rest))).toEqual(["missing dist/three/support.js"]);
});
