import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { onNpm, projectFiles, STYLES } from "./project";

const look = { theme: "overprint", dark: false } as const;
const pkg = (code: string, version: string | null = "0.5.0") => JSON.parse(projectFiles(code, look, version)["package.json"]!);

it("pins the version the editor runs, and brings three only when the code uses it", () => {
  expect(pkg("export default () => null").dependencies).toEqual({ "@datacrusade1999/riso-tape": "0.5.0", react: expect.any(String), "react-dom": expect.any(String) });
  expect(pkg("export default () => null").devDependencies).not.toHaveProperty("@types/three");
  expect(pkg('const { Mesh } = await import("three")').dependencies.three).toBeDefined();
  expect(pkg("const { Mesh } = await import(`three`)").dependencies.three).toBeDefined();
  expect(pkg('import { canRender3D } from "@datacrusade1999/riso-tape/three/support"').dependencies.three).toBeUndefined();
  expect(pkg("", null).dependencies["@datacrusade1999/riso-tape"]).toBe("latest");
});

afterEach(() => void vi.unstubAllGlobals());
it.each<[string, () => Promise<unknown>, boolean]>([
  ["is there", () => Promise.resolve(new Response(null, { status: 200 })), true],
  ["is not there yet", () => Promise.resolve(new Response(null, { status: 404 })), false],
  ["can't be asked about", () => Promise.reject(new TypeError("offline")), false],
  ["is not told of", () => Promise.resolve(new Response(null, { status: 503 })), false],
])("tells whether a version %s", async (_, answer, wanted) => {
  const ask = vi.fn(answer);
  vi.stubGlobal("fetch", ask);
  expect(await onNpm("0.6.0")).toBe(wanted);
  expect(ask).toHaveBeenCalledWith("https://registry.npmjs.org/@datacrusade1999/riso-tape/0.6.0");
});

it("wears the preview's look", () => {
  const page = (theme: "overprint" | "bands" | "gazette", dark: boolean) => projectFiles("", { theme, dark }, null)["index.html"]!;
  expect(page("overprint", false)).toContain('<html lang="en">');
  expect(page("overprint", true)).toContain('data-theme="dark"');
  expect(page("bands", true)).toContain('data-theme="bands" data-scheme="dark"');
  expect(page("bands", true)).toContain('<body data-rt-ground="aurora">');
});

it("loads the stylesheets the site loads", () => {
  const styles = readFileSync(new URL("../lib/styles.ts", import.meta.url), "utf8");
  expect([...styles.matchAll(/^import "@datacrusade1999\/riso-tape\/(.+)";$/gm)].map((m) => m[1])).toEqual(STYLES);
});
