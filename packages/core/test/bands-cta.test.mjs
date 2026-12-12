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

  it("reduced motion stops every animation and stills the bar at 62%", () => {
    const reduce = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduce).toMatch(/animation: none;/);
    expect(reduce).toMatch(/\.rt-cta__bar:not\(\[data-known\]\) \{\s*inline-size: 62%;/);
  });

  it("Button's bar becomes the band fill under Bands, 62% when still", () => {
    const button = src("button/button.css");
    expect(button).toMatch(/:where\(\[data-theme="bands"\]\) \.rt-button__bar \{[^}]*inline-size: 100%;[^}]*--rt-band-teal/);
    expect(button).toMatch(/prefers-reduced-motion[\s\S]*:where\(\[data-theme="bands"\]\) \.rt-button__bar \{\s*inline-size: 62%;/);
  });
});
