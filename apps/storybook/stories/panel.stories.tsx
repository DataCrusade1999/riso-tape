import { Heartbeat, Legend, Link, Panel, StatusBadge } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX } from "react";
import preview from "../.storybook/preview";

const grid: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "var(--rt-space-40)", alignItems: "flex-start" };
const heading: CSSProperties = { margin: "0 0 var(--rt-space-8)", font: "800 18px/1.3 var(--rt-font-family-text)" };

function Panels(): JSX.Element {
  return (
    <div style={grid}>
      {(["theme", "single", "nested"] as const).map((shadow) => (
        <Panel key={shadow} shadow={shadow} aria-labelledby={`panel-${shadow} panel-${shadow}-note`} style={{ flex: "1 1 280px" }} data-testid={`panel-${shadow}`}>
          <h2 id={`panel-${shadow}`} style={heading}>
            Queries today
          </h2>
          <p style={{ margin: "0 0 var(--rt-space-12)", font: "800 28px/1.2 var(--rt-font-family-text)" }}>48,210</p>
          <StatusBadge status="live" size="chip" />
          {/* Inks that read the ground inside a panel: the link and the heartbeat's words. */}
          <Heartbeat status="live" lastReportAt={Date.now() - 12_000} />
          <Link href="#queries">
            Every query
          </Link>
          <p id={`panel-${shadow}-note`} style={{ margin: "var(--rt-space-12) 0 0" }}>shadow="{shadow}"</p>
        </Panel>
      ))}
    </div>
  );
}

const meta = preview.meta({ title: "Components/Panel", component: Panel, parameters: { layout: "padded" } });

/** Overprint: paper, a 3px navy border and the single blue panel shadow. */
export const Overprint = meta.story({ render: () => <Panels /> });

/** Bands on Aurora (board B21): the two-layer bubblegum and ultraviolet shadow by default. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Panels /> });

/** Gazette on lilac (DESIGN.md 14.5): flat raised paper in a 2px carbon frame, no shadow by default. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Panels /> });

/** Dark Bands on Aurora night (DESIGN.md 13.6): the two layers are bubblegum and lilac. */
export const BandsDark = meta.story({ globals: { theme: "bands-dark", ground: "aurora" }, render: () => <Panels /> });

/** Dark Gazette (DESIGN.md 14.10): data in the eight inks keeps a light sheet, a panel with
 * `data-theme="gazette"`. */
export const GazetteDark = meta.story({
  globals: { theme: "gazette-dark", ground: "gazette" },
  render: () => (
    <div style={{ display: "grid", gap: "var(--rt-space-24)" }}>
      <Panels />
      <Panel data-theme="gazette" data-testid="data-sheet" aria-labelledby="sheet-title">
        <h2 id="sheet-title" style={heading}>
          Seats by group
        </h2>
        <Legend
          aria-label="Groups"
          items={[
            { slot: 1, label: "Group A" },
            { slot: 2, label: "Group B" },
            { slot: 3, label: "Group C" },
          ]}
        />
        <Link href="#seats">Every seat</Link>
      </Panel>
    </div>
  ),
});
