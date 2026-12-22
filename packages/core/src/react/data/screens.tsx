// The data screens (DESIGN.md 14.3, board G6): SVG patterns that mark a sub-group of an ink's
// family, never a new identity. No directive: Server Components and client code can both use them.
import type { JSX } from "react";

/** A data ink slot, used in this order and never cycled (DESIGN.md 14.3). */
export type DataSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/**
 * What a mark prints in: a group's slot; "other" for the groups past the eighth; or, in a chart that
 * is not about groups (a total, a turnout), the theme's own two chart inks.
 */
export type DataInk = DataSlot | "other" | "plain" | "plain-2";

/**
 * A screen over an ink: "hatch" runs at 45°, "hatch-back" at 135° (two alliances run in opposite
 * directions), "cross" is both, "dots" a dot screen. Marks under 12px use solids only.
 */
export type DataScreen = "hatch" | "hatch-back" | "cross" | "dots";

export const DATA_SLOTS: readonly DataSlot[] = [1, 2, 3, 4, 5, 6, 7, 8];
export const DATA_SCREENS: readonly DataScreen[] = ["hatch", "hatch-back", "cross", "dots"];

/**
 * The pattern tokens (`pattern.*` in tokens.json), as numbers: SVG pattern attributes take no
 * var(). A test ties each to its token.
 */
export const SCREEN = { pitch: 4, line: 1.8, forward: 45, back: 135, dot: 1.25, other: 1 } as const;

const PLAIN = {
  plain: "var(--_plain-1, var(--_data-1, var(--rt-ink-blue)))",
  "plain-2": "var(--_plain-2, var(--_data-2, var(--rt-ink-pink)))",
};
const ink = (slot: Exclude<DataInk, "other">) => ({ fill: typeof slot === "string" ? PLAIN[slot] : `var(--rt-color-data-cat-${slot})` });
// The data layer brings its own paper and carbon in every theme (DESIGN.md 14.3), as its label inks do.
const ground = { fill: "var(--rt-gazette-raised)" };
const carbon = { fill: "var(--rt-gazette-carbon)" };

/** The id of a screen pattern inside a PatternDefs with this prefix. */
export const screenId = (prefix: string, slot: DataInk, screen?: DataScreen): string =>
  slot === "other" ? `${prefix}-other` : `${prefix}-${slot}-${screen}`;

/**
 * The fill for an SVG data mark, as a CSS value for its `style.fill` (the `fill` attribute takes no
 * var()): the slot's solid ink, or a screen or Other's carbon dots from the PatternDefs with this
 * prefix on the page.
 */
export function screenFill(slot: DataInk, screen?: DataScreen, prefix = "rt-screen"): string {
  if (slot !== "other" && !screen) return ink(slot).fill;
  return `url(#${screenId(prefix, slot, screen)})`;
}

/** Marks too small for a screen (board G6): a sub-group is a ring of its family's ink, Other is grey. */
export function dotInk(slot: DataInk, screen?: DataScreen): { fill: string; stroke?: string } {
  const solid = slot === "other" ? "var(--rt-color-data-margin-1)" : ink(slot).fill;
  return screen ? { fill: "none", stroke: solid } : { fill: solid };
}

/** One screen as an SVG pattern; ScreenPattern goes inside a <defs>. */
export function ScreenPattern({ id, slot, screen }: { id: string; slot: DataInk; screen?: DataScreen }): JSX.Element {
  const { pitch, line, forward, back, dot, other } = SCREEN;
  const half = pitch / 2;
  const angle = screen === "hatch-back" ? back : forward;
  const rotated = slot !== "other" && screen !== "dots";
  return (
    <pattern id={id} width={pitch} height={pitch} patternUnits="userSpaceOnUse" patternTransform={rotated ? `rotate(${angle})` : undefined}>
      <rect width={pitch} height={pitch} style={ground} />
      {slot === "other" ? (
        <circle cx={half} cy={half} r={other} style={carbon} />
      ) : screen === "dots" ? (
        <circle cx={half} cy={half} r={dot} style={ink(slot)} />
      ) : (
        <>
          <rect width={line} height={pitch} style={ink(slot)} />
          {screen === "cross" ? <rect width={pitch} height={line} style={ink(slot)} /> : null}
        </>
      )}
    </pattern>
  );
}
