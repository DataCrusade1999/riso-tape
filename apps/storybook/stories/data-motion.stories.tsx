// Chart motion under Gazette (DESIGN.md 14.6, board G9, #264), on plain marks: the contract the
// Gazette charts build on (#268 to #270). The chart root carries data-rt-build, which the charts
// set through an internal hook; this page sets it by hand. Each mark carries data-rt-motion.
// Under Overprint, Bands or reduced motion nothing moves and every mark is final at once.
import { Button } from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, type JSX, useEffect, useState } from "react";
import preview from "../.storybook/preview";

const YEARS = [
  { year: "Year one", rows: [{ label: "Group A", slot: 1, value: 56 }, { label: "Group B", slot: 2, value: 10 }, { label: "Group C", slot: 6, value: 4 }] },
  { year: "Year two", rows: [{ label: "Group A", slot: 1, value: 44 }, { label: "Group B", slot: 2, value: 18 }, { label: "Group C", slot: 6, value: 7 }] },
];
const LINE = "M0 60 L60 48 L120 52 L180 30 L240 34 L300 12";
const text: CSSProperties = { color: "var(--rt-color-text-primary)", font: "400 16px/1.3 var(--rt-font-family-text)" };
const frame: CSSProperties = { display: "grid", gap: "var(--rt-space-24)", padding: "var(--rt-space-24)", background: "var(--rt-color-surface-raised)", border: "2px solid var(--rt-color-border-strong)", maxInlineSize: 760 };
const vars = (v: Record<string, number>) => v as CSSProperties;

function Marks(): JSX.Element {
  const [build, setBuild] = useState<"wait" | "run">("wait");
  const [y, setY] = useState(0);
  // On screen at once in a story, so it runs on the first frame.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setBuild("run"));
    return () => cancelAnimationFrame(raf);
  }, []);
  const { year, rows } = YEARS[y]!;
  return (
    <div style={{ ...text, ...frame }} data-rt-build={build} data-testid="chart">
      <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Share of seats, {year}</h2>
      <div style={{ display: "grid", gridTemplateColumns: "max-content 1fr 3ch", gap: "var(--rt-space-8) var(--rt-space-12)", alignItems: "center" }}>
        {rows.map((r, i) => (
          <div key={r.label} style={{ display: "contents" }}>
            <span>{r.label}</span>
            <span
              data-rt-motion="grow-x"
              data-testid={`bar-${i}`}
              style={{ ...vars({ "--_order": i }), inlineSize: `${r.value}%`, blockSize: 24, background: `var(--rt-color-data-cat-${r.slot})`, outline: "1px solid var(--rt-color-border-strong)" }}
            />
            <strong style={{ textAlign: "end" }}>{r.value}</strong>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(20, 16px)", gap: 4 }} aria-label="40 units, 24 filled" role="img">
        {Array.from({ length: 40 }, (_, i) => (
          <span
            key={i}
            data-rt-motion="fill"
            style={{ ...vars({ "--_at": i / 39 }), blockSize: 16, background: i < 24 ? "var(--rt-color-data-cat-7)" : "var(--rt-color-surface-sunk)", outline: "1px solid var(--rt-color-border-strong)" }}
          />
        ))}
      </div>
      <svg viewBox="0 0 300 70" style={{ inlineSize: 300, overflow: "visible" }} role="img" aria-label="Group A over six counts, rising from 10 to 58">
        <path d={LINE} pathLength={1} data-rt-motion="draw" fill="none" style={{ stroke: "var(--rt-color-data-cat-1)", strokeWidth: 3 }} />
      </svg>
      <div>
        <Button variant="secondary" onClick={() => setY((n) => 1 - n)}>
          Show {YEARS[1 - y]!.year.toLowerCase()}
        </Button>
      </div>
    </div>
  );
}

const meta = preview.meta({ title: "Foundations/Data motion", parameters: { layout: "padded" } });

/** Gazette on lilac: bars grow, units fill and the line draws, once; the button tweens the bars to the other year. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Marks /> });

/** Overprint keeps data still (DESIGN.md 5): the same marks, final at once, and a cut on change. */
export const Overprint = meta.story({ render: () => <Marks /> });
