// The Bands rules in component CSS (DESIGN.md 13.4, board B21): theme-specific looks sit under
// :where([data-theme="bands"]), so they add no specificity and an attribute option still wins.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = (p) => readFileSync(new URL(`../src/react/${p}`, import.meta.url), "utf8");

describe("Bands component CSS", () => {
  it("Panel: one panel shadow in Overprint, the two-layer stack in Bands", () => {
    const css = src("panel/panel.css");
    expect(css).toMatch(/\.rt-panel \{[^}]*box-shadow: var\(--_panel-cast, var\(--rt-shadow-panel\)\)/);
    expect(css).toMatch(/:where\(\[data-theme="bands"\]\) \.rt-panel \{[^}]*box-shadow: var\(--rt-shadow-stacked\)/);
  });

  it("Panel resets the ground inks to paper, so links read inside it on any ground", () => {
    const css = src("panel/panel.css");
    for (const k of ["surface", "text", "link", "border", "shadow"]) {
      expect(css).toContain(`--rt-ground-${k}: var(--_panel-${k}, var(--rt-ground-paper-${k}));`);
    }
  });

  it("StatusBadge: Bands Live swaps the dot for the tick; the sticker never animates", () => {
    const css = src("status/status.css");
    expect(css).toMatch(/:where\(\[data-theme="bands"\]\) \.rt-status\[data-status="live"\] \.rt-glyph-dot \{\s*display: none;/);
    expect(css).toMatch(/:where\(\[data-theme="bands"\]\) \.rt-status\[data-status="live"\] \.rt-glyph-tick \{\s*display: inline;/);
    expect(css).toMatch(/:where\(\[data-theme="bands"\]\) \.rt-status\[data-status="live"\] \.rt-beat-dot \{\s*--_beat-rest: var\(--rt-ink-navy\);/);
    const sticker = css.match(/\.rt-status\[data-sticker\] \{[^}]*\}/)[0];
    expect(sticker).not.toMatch(/animation|transition/);
  });

  it("every theme rule is wrapped in :where()", () => {
    for (const p of ["panel/panel.css", "status/status.css"]) {
      const bare = src(p).match(/(^|[\s,}])\[data-theme="bands"\]/gm);
      expect(bare, p).toBeNull();
    }
  });
});
