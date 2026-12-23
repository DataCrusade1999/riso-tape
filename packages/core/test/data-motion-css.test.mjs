// Chart motion (DESIGN.md 14.6, #264): marks move only under Gazette and only without reduced
// motion. Everything else shows the final state at once, so these rules are checked in the source:
// every animation or transition sits in a prefers-reduced-motion: no-preference block under
// :where([data-theme="gazette"]), and the data-reduce-motion switch turns all of it off.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/react/styles/data-motion.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = JSON.parse(readFileSync(new URL("../../../tokens/tokens.json", import.meta.url), "utf8"));
const design = readFileSync(new URL("../../../DESIGN.md", import.meta.url), "utf8");

/** The body of the block that opens at `start` (the index of its "{"), by brace counting. */
function block(text, start) {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return text.slice(start + 1, i);
  }
  throw new Error("unbalanced braces");
}

const rules = (text) => [...text.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
const moves = (body) => [...body.matchAll(/\b(?:animation|transition)(?:-[\w-]+)?\s*:\s*([^;]+)/g)].some(([, value]) => !["none", "0s"].includes(value.trim()));

const mediaAt = css.indexOf("@media (prefers-reduced-motion: no-preference)");
const open = css.indexOf("{", mediaAt);
const media = block(css, open);
const outside = (css.slice(0, mediaAt) + css.slice(open + media.length + 2)).replace(/@keyframes[^{]*\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, "");

describe("chart motion CSS", () => {
  it("moves nothing outside the no-preference block", () => {
    expect(mediaAt).toBeGreaterThan(-1);
    for (const { sel, body } of rules(outside)) expect(moves(body), sel).toBe(false);
  });

  it("scopes every rule that moves to Gazette, without adding specificity", () => {
    const moving = rules(media).filter(({ body }) => /animation|transition/.test(body));
    expect(moving.length).toBeGreaterThan(0);
    for (const { sel } of moving) {
      for (const part of sel.split(",")) expect(part.trim(), sel).toMatch(/^:where\(\[data-theme="gazette"\]\) \[data-rt-build/);
    }
  });

  it("turns everything off under the data-reduce-motion switch", () => {
    expect(outside).toMatch(/\[data-reduce-motion="true"\] \[data-rt-build\] \[data-rt-motion\] \{\s*animation: none;\s*transition: none;\s*\}/);
  });

  it("holds marks at their start only while waiting or running, never in server HTML", () => {
    for (const { sel, body } of rules(media).filter(({ body }) => /animation-name/.test(body))) {
      expect(sel, body).not.toMatch(/\[data-rt-build\] /);
      expect(sel).toMatch(/\[data-rt-build="(wait|run)"\]/);
    }
  });

  it("uses the 14.6 tokens, with the values the spec prints", () => {
    const d = tokens.motion.duration;
    for (const name of ["grow", "fill", "draw", "tween"]) {
      expect(css, name).toContain(`var(--rt-motion-duration-${name})`);
      const row = design.match(new RegExp(`^\\| \`${name}\` \\| (\\d+)ms`, "m"));
      expect(row, `DESIGN.md 14.6 row for ${name}`).not.toBeNull();
      expect(d[name].$value, name).toEqual({ value: Number(row[1]), unit: "ms" });
    }
    expect(css).toContain("var(--rt-motion-stagger-step)");
  });
});
