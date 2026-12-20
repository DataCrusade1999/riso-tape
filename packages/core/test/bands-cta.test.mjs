// The Bands call to action and the band-fill loader (DESIGN.md 13.4, boards B18, B19, B21).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = (p) => readFileSync(new URL(`../src/react/${p}`, import.meta.url), "utf8");

describe("Bands call to action CSS", () => {
  const css = src("cta/cta.css");

  it("Bands takes the coral and teal shadow pair and the gold sticker", () => {
    const bands = css.match(/:where\(\[data-theme="bands"\]\) \.rt-cta \{[^}]*\}/)[0];
    expect(bands).toContain("--_s1: var(--rt-band-coral)");
    expect(bands).toContain("--_s2: var(--rt-band-teal)");
    expect(bands).toContain("--_sticker-bg: var(--rt-band-gold)");
  });

  it("the shadow stacks two layers, never more", () => {
    for (const m of css.matchAll(/--_shadow-(rest|hover):([^;]*);/g)) {
      expect(m[2].split(/,(?![^(]*\))/).length, m[0]).toBeLessThanOrEqual(2);
    }
  });

  it("reduced motion stops every animation and stills an unknown bar at 62%", () => {
    const reduce = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduce).toMatch(/animation: none;/);
    expect(reduce).toMatch(/\.rt-cta__bar:not\(\[data-known\], \.rt-cta__slide\) \{\s*--_pct: 62%;/);
  });

  it("the band strip takes Bands' five colours, solid segments only", () => {
    const strip = src("styles/band-strip.css");
    const bands = strip.match(/:where\(\[data-theme="bands"\]\) \.rt-band-strip \{[^}]*\}/)[0];
    for (const c of ["teal", "gold", "coral", "magenta", "nile"]) expect(bands).toContain(`var(--rt-band-${c})`);
  });

  it("Button shows the band strip as its bar only under Bands, 62% when still", () => {
    const button = src("button/button.css");
    expect(button).toMatch(/\.rt-button__bar > \.rt-band-strip \{\s*display: none;/);
    expect(button).toMatch(/:where\(\[data-theme="bands"\]\) \.rt-button__bar > \.rt-band-strip \{\s*display: flex;/);
    expect(button).toMatch(/prefers-reduced-motion[\s\S]*:where\(\[data-theme="bands"\]\) \.rt-button__bar \{\s*inline-size: 62%;/);
  });

  it("no gradient in any of these files (check-react-dist bans them)", () => {
    for (const p of ["cta/cta.css", "styles/band-strip.css", "button/button.css"]) {
      expect(src(p).replace(/\/\*[\s\S]*?\*\//g, ""), p).not.toMatch(/(linear|conic)-gradient\(/);
    }
  });
});
