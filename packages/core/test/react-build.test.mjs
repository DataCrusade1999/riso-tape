// Builds test/fixtures/react-src (one server-safe file, one client file, a barrel) with the real
// tsdown options and checks the output: the "use client" banner lands on the client chunk only,
// declarations are emitted in unbundle mode, and checkReactDist accepts the result.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, test } from "vitest";
import { build } from "tsdown";
import { reactBuildOptions } from "../scripts/react-build-options.mjs";
import { checkReactDist } from "../scripts/check-react-dist.mjs";

const srcDir = fileURLToPath(new URL("./fixtures/react-src", import.meta.url));
let outDir;

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), "rt-build-"));
  await build({
    ...reactBuildOptions({ srcDir, outDir }),
    tsconfig: join(srcDir, "tsconfig.json"),
    config: false,
    logLevel: "warn",
  });
  writeFileSync(join(outDir, "styles.css"), "/* a/a.css */\n.a {}\n");
}, 120_000);

afterAll(() => outDir && rmSync(outDir, { recursive: true, force: true }));

const read = (f) => readFileSync(join(outDir, f), "utf8");

test("one output module per source module", () => {
  for (const f of ["index.js", "server.js", "client.js"]) expect(existsSync(join(outDir, f)), f).toBe(true);
});

test('"use client" opens the client chunk once and no other chunk', () => {
  expect(read("client.js").trimStart().startsWith('"use client"')).toBe(true);
  expect(read("client.js").match(/["']use client["']/g)).toHaveLength(1);
  expect(read("server.js")).not.toMatch(/use client/);
  expect(read("index.js")).not.toMatch(/use client/);
});

test("declarations are emitted in unbundle mode", () => {
  for (const f of ["index.d.ts", "server.d.ts", "client.d.ts"]) expect(existsSync(join(outDir, f)), f).toBe(true);
  expect(read("client.d.ts")).toMatch(/Toggle/);
});

test("checkReactDist accepts the build", () => {
  expect(checkReactDist({ srcDir, distDir: outDir })).toEqual([]);
});
