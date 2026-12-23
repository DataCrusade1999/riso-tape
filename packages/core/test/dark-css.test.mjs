// The dark forms' component CSS (DESIGN.md 2.2, 13.6 and 14.10; boards N1 to N9). Everything a dark
// form changes is one table of inherited values in base.css, set where a theme starts and read by the
// parts, so a light section on a dark page, or a dark one inside that, gets its own at any depth.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src/react", import.meta.url));
const files = readdirSync(SRC, { recursive: true }).map(String).filter((f) => f.endsWith(".css"));
const parse = (f) => postcss.parse(readFileSync(join(SRC, f), "utf8"));
const parts = files.filter((f) => !f.endsWith("base.css"));

const DARK = ['[data-theme="dark"]', '[data-theme="bands"][data-scheme="dark"]', '[data-theme="gazette"][data-scheme="dark"]'];

const inks = (selector) => {
  const out = new Map();
  parse("styles/base.css").walkRules((r) => {
    if (r.parent.name === "layer" && r.selectors.includes(selector)) r.walkDecls((d) => out.set(d.prop, d.value));
  });
  return out;
};

describe("dark component CSS", () => {
  it.each(DARK)("starts every value %s changes again wherever a theme starts", (scope) => {
    const start = inks("[data-theme]");
    const dark = inks(scope);
    expect(dark.size).toBeGreaterThan(5);
    for (const name of dark.keys()) expect(start.has(name), name).toBe(true);
    // The focus ring reads a role, so it too has to resolve where the theme starts.
    expect(start.get("--_ring")).toContain("var(--rt-color-focus-ring)");
  });

  it("reads every value of the table in some part, and reads one whose light form is the part's own with a fallback", () => {
    // The charts' inks reach a mark as a style, so they are read there and not in a stylesheet.
    const css = [...files, "data/screens.tsx"].map((f) => readFileSync(join(SRC, f), "utf8")).join("\n");
    for (const [name, value] of inks("[data-theme]")) {
      const reads = css.match(new RegExp(`var\\(${name}\\b(?!-)[,)]`, "g")) ?? [];
      expect(reads.length, name).toBeGreaterThan(0);
      if (value === "initial") expect(reads.filter((r) => r.endsWith(")")).length, `${name} read without a fallback`).toBe(0);
    }
  });

  it("prints overprints with screen, not multiply, on Overprint's dark ground, and flat on the others", () => {
    expect(inks("[data-theme]").get("--_blend")).toBe("multiply");
    expect(inks(DARK[0]).get("--_blend")).toBe("screen");
    for (const scope of DARK.slice(1)) expect(inks(scope).get("--_blend"), scope).toBe("normal");
  });

  it("keeps navy and deep out of component rules that have no theme of their own", () => {
    // Allowed: parts that keep a light surface in every theme, so navy reads on it.
    const allowed = [/^\.rt-cassette(\[data-variant="alt"\])?$/, /^\.rt-glyph-dot$/, /inked/];
    const found = [];
    for (const f of parts)
      parse(f).walkDecls((d) => {
        if (!/var\(--rt-ink-(navy|deep)\)/.test(d.value)) return;
        const sel = d.parent.selector ?? "";
        if (/data-theme=/.test(sel) || allowed.some((re) => re.test(sel))) return;
        found.push(`${f} ${sel} { ${d.prop} }`);
      });
    expect(found).toEqual([]);
  });

  it("names no dark form outside the table: a rule that matched by ancestor would reach a light section inside", () => {
    for (const f of parts)
      parse(f).walkRules((r) => {
        expect(r.selector, f).not.toMatch(/data-scheme|data-theme="dark"/);
      });
  });

  it("wraps every theme rule outside base.css in :where()", () => {
    for (const f of parts)
      parse(f).walkRules((r) => {
        for (const s of r.selectors) expect(s.replace(/:where\([^)]*\)/g, ""), `${f} ${s}`).not.toContain("data-theme");
      });
  });
});
