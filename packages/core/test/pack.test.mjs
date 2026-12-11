// check-pack and size-report (#113).
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { checkPack, exportTargets } from "../scripts/check-pack.mjs";
import { jsSizes, sizeReport } from "../scripts/size-report.mjs";

const PKG = {
  exports: {
    "./css/*": "./dist/css/*",
    "./react": { types: "./dist/react/index.d.ts", default: "./dist/react/index.js" },
    "./react/styles.css": "./dist/react/styles.css",
  },
  dependencies: { "radix-ui": "^1" },
  devDependencies: { vitest: "^5" },
};
const GOOD = [
  "package/package.json",
  "package/README.md",
  "package/LICENSE",
  "package/dist/css/tokens.css",
  "package/dist/react/index.js",
  "package/dist/react/index.d.ts",
  "package/dist/react/styles.css",
];

describe("checkPack", () => {
  test("a clean tarball passes", () => {
    expect(checkPack(GOOD, PKG)).toEqual([]);
  });
  test("exportTargets walks conditions", () => {
    expect(exportTargets(PKG.exports)).toEqual(["./dist/css/*", "./dist/react/index.d.ts", "./dist/react/index.js", "./dist/react/styles.css"]);
  });
  test("stray files, missing exports, a missing README and dev-only dependencies fail", () => {
    const files = [...GOOD.filter((f) => f !== "package/dist/react/styles.css" && f !== "package/README.md"), "package/src/react/button.tsx", "package/.env"];
    const errors = checkPack(files, { ...PKG, dependencies: { ...PKG.dependencies, vitest: "^5" } });
    expect(errors).toEqual([
      "unexpected file in the tarball: package/src/react/button.tsx",
      "unexpected file in the tarball: package/.env",
      "missing from the tarball: package/README.md",
      "export ./dist/react/styles.css is missing from the tarball",
      "vitest is both a dependency and a devDependency",
    ]);
  });
  test("a wildcard export must match a file", () => {
    expect(checkPack(GOOD.filter((f) => !f.startsWith("package/dist/css/")), PKG)).toEqual(["export ./dist/css/* matches nothing in the tarball"]);
  });
});

describe("sizeReport", () => {
  const dist = mkdtempSync(join(tmpdir(), "rt-size-"));
  mkdirSync(join(dist, "react", "button"), { recursive: true });
  writeFileSync(join(dist, "react", "index.js"), "export {};\n");
  writeFileSync(join(dist, "react", "button", "button.js"), "x".repeat(1000));
  writeFileSync(join(dist, "react", "styles.css"), "a{}".repeat(100));

  test("groups JS by component folder", () => {
    const rows = jsSizes(dist);
    expect(rows.map((r) => [r.group, r.raw])).toEqual([["react/button", 1000], ["react/index", 11]]);
    expect(rows[0].gzip).toBeLessThan(1000);
  });
  test("flags a stylesheet over budget", () => {
    expect(sizeReport(dist, 1000).overBudget).toBe(false);
    const over = sizeReport(dist, 100);
    expect(over.overBudget).toBe(true);
    expect(over.markdown).toContain("| react/styles.css (budget 100 raw, 12288 gzip) | 300 |");
    expect(sizeReport(dist, 1000, 5).overBudget).toBe(true);
  });
});
