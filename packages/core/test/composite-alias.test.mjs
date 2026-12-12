// A whole-token alias of a typography or shadow token (#143) points at the target's variables.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadTokens } from "../scripts/tokens-lib.mjs";

const BUILD = fileURLToPath(new URL("../scripts/build.mjs", import.meta.url));

describe("whole-token aliases of composites", () => {
  const dir = mkdtempSync(join(tmpdir(), "rt-composite-"));
  const tree = loadTokens();
  tree.typography.desktop["h1-alias"] = { $type: "typography", $value: "{typography.desktop.h1}" };
  tree.shadow["rest-alias"] = { $type: "shadow", $value: "{shadow.rest}" };
  const source = join(dir, "tokens.json");
  writeFileSync(source, JSON.stringify(tree, null, 2));
  const out = join(dir, "dist");
  const run = spawnSync(process.execPath, [BUILD], { encoding: "utf8", env: { ...process.env, RISO_TOKENS: source, RISO_DIST: out } });
  const css = () => readFileSync(join(out, "css/tokens.css"), "utf8");

  it("builds", () => {
    expect(run.status, run.stderr).toBe(0);
  });

  it("typography gives one var() per longhand", () => {
    for (const suffix of ["-font-family", "-font-size", "-font-weight", "-letter-spacing", "-line-height"]) {
      expect(css()).toContain(`--rt-typography-desktop-h1-alias${suffix}: var(--rt-typography-desktop-h1${suffix});`);
    }
  });

  it("shadow points at the target", () => {
    expect(css()).toContain("--rt-shadow-rest-alias: var(--rt-shadow-rest);");
  });
});
