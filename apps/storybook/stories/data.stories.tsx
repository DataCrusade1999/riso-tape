// Data primitives (DESIGN.md 14.3, board G6): Swatch, Legend and PatternDefs. Group names are
// made up: the boards' real-world data stays on the private canvas.
import { type DataScreen, type DataSlot, Legend, type LegendItem, PatternDefs, screenFill, Swatch } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX } from "react";
import preview from "../.storybook/preview";

const SLOTS: DataSlot[] = [1, 2, 3, 4, 5, 6, 7, 8];
const SCREENS: (DataScreen | undefined)[] = [undefined, "hatch", "hatch-back", "cross", "dots"];
const INKS = ["Saffron", "Sky", "Red", "Green", "Yellow", "Maroon", "Indigo", "Violet"];
const text: CSSProperties = { color: "var(--rt-color-text-primary)", font: "400 15px/1.3 var(--rt-font-family-text)" };
const cell: CSSProperties = { padding: "var(--rt-space-8) var(--rt-space-12)", textAlign: "start", fontWeight: 400 };

/** Every slot, solid and under each screen, and Other: what each swatch looks like at 16px. */
function SwatchTable(): JSX.Element {
  return (
    // Wider than a phone, so it scrolls in its own region (DESIGN.md 3.14), not the page.
    <div role="region" aria-label="Data inks and their screens" tabIndex={0} style={{ overflowX: "auto" }}>
      <table style={{ ...text, borderCollapse: "collapse" }}>
        <caption style={{ textAlign: "start", fontWeight: 800, fontSize: 18, paddingBlockEnd: "var(--rt-space-8)" }}>Data inks and their screens</caption>
        <thead>
          <tr>
            <th scope="col" style={cell}>
              Slot
            </th>
            {SCREENS.map((s) => (
              <th key={s ?? "solid"} scope="col" style={cell}>
                {s ?? "solid"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((slot) => (
            <tr key={slot}>
              <th scope="row" style={cell}>
                {slot}, {INKS[slot - 1]}
              </th>
              {SCREENS.map((s) => (
                <td key={s ?? "solid"} style={cell} data-testid={`swatch-${slot}-${s ?? "solid"}`}>
                  <Swatch slot={slot} screen={s} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row" style={cell}>
              Other
            </th>
            <td style={cell} colSpan={SCREENS.length}>
              <Swatch slot="other" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const GROUPS: LegendItem[] = [
  { label: "Group A", slot: 1 },
  { label: "Allies of A", slot: 1, screen: "hatch" },
  { label: "Group B", slot: 2 },
  { label: "Allies of B", slot: 2, screen: "hatch-back" },
  { label: "Group C", slot: 6 },
  { label: "Group D", slot: 4 },
  { label: "Others", slot: "other" },
];
const SEATS = [240, 37, 99, 47, 22, 29, 69];

/** A share bar sketch filled from one PatternDefs: what a chart does with the screens (#268). */
function ScreenedBar(): JSX.Element {
  // A block per group, 2px apart, each its own SVG so the screens keep their 4px pitch at any width.
  return (
    <figure style={{ ...text, margin: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--rt-space-12)", maxInlineSize: 760 }}>
      <PatternDefs prefix="story" />
      <div style={{ display: "flex", gap: 2, minInlineSize: 0 }} aria-hidden="true">
        {GROUPS.map((g, i) => (
          <svg key={String(g.label)} style={{ flex: `${SEATS[i]} 1 0`, minInlineSize: 0, blockSize: 40, display: "block" }}>
            <rect width="100%" height="100%" style={{ fill: screenFill(g.slot, g.screen, "story") }} />
          </svg>
        ))}
      </div>
      <figcaption>
        <Legend items={GROUPS} aria-label="Groups" />
      </figcaption>
    </figure>
  );
}

const meta = preview.meta({ title: "Components/Data primitives", component: Legend, parameters: { layout: "padded" } });

/** Every swatch (eight slots, solid and under four screens, and Other) and a legend. The inks are the same in every theme; the border follows it. */
export const States = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--rt-space-32)" }}>
      <Legend items={GROUPS} aria-label="Groups" />
      <SwatchTable />
    </div>
  ),
});

/** A swatch and a word per series, in a row that wraps. Allies take their family's ink as a hatch. */
export const LegendRow = meta.story({ name: "Legend", render: () => <Legend items={GROUPS} aria-label="Groups" /> });

/** One PatternDefs per chart or page; marks take screenFill(slot, screen, prefix). */
export const Patterns = meta.story({ name: "PatternDefs", render: () => <ScreenedBar /> });

/** Gazette on lilac (board G6): the same inks, carbon borders, on raised paper. */
export const Gazette = meta.story({
  globals: { theme: "gazette", ground: "gazette" },
  render: () => (
    <div style={{ display: "grid", gap: "var(--rt-space-40)", padding: "var(--rt-space-24)", background: "var(--rt-color-surface-raised)", border: "2px solid var(--rt-color-border-strong)" }}>
      <ScreenedBar />
      <SwatchTable />
    </div>
  ),
});
