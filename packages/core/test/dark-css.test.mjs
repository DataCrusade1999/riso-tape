// The dark theme's component CSS (DESIGN.md 2.2, boards N1 to N5). Most of it is a set of inherited
// inks in base.css, so a light section inside a dark page gets the light ones back; a few parts
// change shape under :where([data-theme="dark"]), which adds no specificity.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src/react", import.meta.url));
const files = readdirSync(SRC, { recursive: true }).map(String).filter((f) => f.endsWith(".css"));
const parse = (f) => postcss.parse(readFileSync(join(SRC, f), "utf8"));

const inks = (selector) => {
  const out = new Map();
  parse("styles/base.css").walkRules((r) => {
    if (r.parent.name === "layer" && r.selectors.includes(selector)) r.walkDecls((d) => out.set(d.prop, d.value));
  });
  return out;
};

describe("dark component CSS", () => {
  it("declares every ink the dark theme changes again where any theme starts", () => {
    const start = inks("[data-theme]");
    const dark = inks('[data-theme="dark"]');
    expect(dark.size).toBeGreaterThan(5);
    for (const name of dark.keys()) expect(start.has(name), name).toBe(true);
    // The focus ring reads a role, so it too has to resolve where the theme starts.
    expect(start.get("--_ring")).toContain("var(--rt-color-focus-ring)");
  });

  it("prints overprints with screen, not multiply", () => {
    expect(inks("[data-theme]").get("--_blend")).toBe("multiply");
    expect(inks('[data-theme="dark"]').get("--_blend")).toBe("screen");
  });

  it("keeps navy and deep out of component rules that have no theme of their own", () => {
    // Allowed: parts that keep a light surface in every theme, so navy reads on it.
    const allowed = [/^\.rt-cassette$/, /^\.rt-glyph-dot$/, /inked/];
    const found = [];
    for (const f of files.filter((f) => !f.endsWith("base.css")))
      parse(f).walkDecls((d) => {
        if (!/var\(--rt-ink-(navy|deep)\)/.test(d.value)) return;
        const sel = d.parent.selector ?? "";
        if (/data-theme=/.test(sel) || allowed.some((re) => re.test(sel))) return;
        found.push(`${f} ${sel} { ${d.prop} }`);
      });
    expect(found).toEqual([]);
  });

  it("wraps every theme rule outside base.css in :where()", () => {
    for (const f of files.filter((f) => !f.endsWith("base.css")))
      parse(f).walkRules((r) => {
        for (const s of r.selectors) expect(s.replace(/:where\([^)]*\)/g, ""), `${f} ${s}`).not.toContain("data-theme");
      });
  });
});
