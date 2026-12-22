// DTCG $deprecated (#79): the build keeps emitting a deprecated token, marks it in tokens.css
// and tokens.d.ts, warns, and fails when a live token aliases a deprecated one.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkDeprecations, deprecations, loadTokens } from "../scripts/tokens-lib.mjs";

const BUILD = fileURLToPath(new URL("../scripts/build.mjs", import.meta.url));

function buildWith(mutate) {
  const dir = mkdtempSync(join(tmpdir(), "rt-deprecated-"));
  const tree = loadTokens();
  mutate(tree);
  const source = join(dir, "tokens.json");
  writeFileSync(source, JSON.stringify(tree, null, 2));
  const out = join(dir, "dist");
  const run = spawnSync(process.execPath, [BUILD], {
    encoding: "utf8",
    env: { ...process.env, RISO_TOKENS: source, RISO_DIST: out },
  });
  return { run, read: (p) => readFileSync(join(out, p), "utf8") };
}

const MESSAGE = "Use ink.blue.";
const addDeprecated = (tree) => {
  tree.ink["old-blue"] = { $type: "color", $value: "{ink.blue}", $deprecated: MESSAGE };
};

describe("deprecated tokens in the build", () => {
  const { run, read } = buildWith(addDeprecated);

  it("builds and warns once, naming the token and the message", () => {
    expect(run.status, run.stderr).toBe(0);
    expect(run.stderr).toContain(`ink.old-blue is deprecated: ${MESSAGE}`);
    expect(run.stderr.match(/ink\.old-blue is deprecated/g)).toHaveLength(1);
  });

  it("tokens.css keeps the variable and puts a comment naming the replacement right above it", () => {
    const lines = read("css/tokens.css").split("\n");
    const i = lines.findIndex((l) => l.trim().startsWith("--rt-ink-old-blue:"));
    expect(i).toBeGreaterThan(0);
    expect(lines[i].trim()).toBe("--rt-ink-old-blue: var(--rt-ink-blue);");
    expect(lines[i - 1].trim()).toBe(`/* Deprecated: ${MESSAGE} */`);
  });

  it("tokens.d.ts tags the key with @deprecated, so editors strike it through", () => {
    const lines = read("tokens.d.ts").split("\n");
    const i = lines.findIndex((l) => l.trim().startsWith('readonly "old-blue":'));
    expect(i).toBeGreaterThan(0);
    expect(lines[i - 1].trim()).toBe(`/** @deprecated ${MESSAGE} */`);
    expect(read("tokens.d.ts").match(/@deprecated/g)).toHaveLength(1);
  });

  it("tokens.js, theme.css and tokens.json still carry the token", () => {
    expect(read("tokens.js")).toContain('"old-blue": "#0078bf"');
    expect(read("css/theme.css")).toContain("--color-ink-old-blue: var(--rt-ink-old-blue);");
    expect(JSON.parse(read("tokens.json")).ink["old-blue"].$deprecated).toBe(MESSAGE);
  });
});

describe("a live token aliasing a deprecated one", () => {
  it("fails the build and names both tokens", () => {
    const { run } = buildWith((tree) => {
      addDeprecated(tree);
      tree.ink["still-old"] = { $type: "color", $value: "{ink.old-blue}" };
    });
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain("ink.still-old aliases the deprecated token ink.old-blue");
  }, 30_000);
});

describe("deprecations()", () => {
  it("inherits a group's $deprecated, lets a token override it, and maps true to a default message", () => {
    const tree = {
      old: {
        $deprecated: "Use new.*",
        a: { $type: "color", $value: "#000000" },
        b: { $type: "color", $value: "#000000", $deprecated: false },
        c: { $type: "color", $value: "#000000", $deprecated: "Use new.c." },
      },
      d: { $type: "color", $value: "#000000", $deprecated: true },
      e: { $type: "color", $value: "#000000" },
    };
    expect([...deprecations(tree)]).toEqual([
      ["old.a", "Use new.*"],
      ["old.c", "Use new.c."],
      ["d", "Deprecated."],
    ]);
  });

  it("finds aliases inside composite values", () => {
    const tree = {
      ink: { old: { $type: "color", $value: "#000000", $deprecated: true } },
      shadow: { s: { $type: "shadow", $value: { offsetX: "1px", offsetY: "1px", blur: "0px", spread: "0px", color: "{ink.old}" } } },
    };
    expect(() => checkDeprecations(tree)).toThrow("shadow.s aliases the deprecated token ink.old");
  });

  it("the shipped tokens have no live alias to a deprecated token", () => {
    expect(() => checkDeprecations(loadTokens())).not.toThrow();
  });
});
