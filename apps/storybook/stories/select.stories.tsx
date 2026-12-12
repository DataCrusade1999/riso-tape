import { Panel, Select } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX } from "react";
import preview from "../.storybook/preview";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "var(--rt-space-24)", alignItems: "start" };

const RANGES = [
  { value: "hour", label: "Last hour", group: "Recent" },
  { value: "day", label: "Today", group: "Recent" },
  { value: "week", label: "Last 7 days", group: "Recent" },
  { value: "month", label: "Last 30 days", group: "Recent" },
  { value: "custom", label: "Custom range", group: "Recent", disabled: true },
];

function SelectStates(): JSX.Element {
  return (
    <div style={row}>
      <Select label="Rest" options={RANGES} defaultValue="day" />
      <Select label="Placeholder" options={RANGES} placeholder="Pick a range" />
      <Select label="Disabled" options={RANGES} defaultValue="day" disabled />
      <Select label="Error" options={RANGES} placeholder="Pick a range" error="Choose a range first." />
      <Select label="Loading" options={RANGES} defaultValue="day" loading />
      <Select label="Native" options={RANGES} defaultValue="day" native helper="The phone's own picker." />
    </div>
  );
}

const meta = preview.meta({ title: "Components/Select", component: Select, parameters: { layout: "padded" } });

export const States = meta.story({ render: () => <SelectStates /> });
/** Look B, the navy row (picked). Room below for the list. */
export const OpenRow = meta.story({
  render: () => (
    <div style={{ maxInlineSize: "320px", minBlockSize: "420px" }}>
      <Select label="Range" options={RANGES} defaultValue="day" />
    </div>
  ),
});
/** Look A (opt-in): the tint and a 6px bar. */
export const OpenTint = meta.story({
  render: () => (
    <div style={{ maxInlineSize: "320px", minBlockSize: "420px" }}>
      <Select label="Range" options={RANGES} defaultValue="day" activeLook="tint" />
    </div>
  ),
});
/** Bands on Aurora (board B23 Bands): the ultraviolet row. */
export const Bands = meta.story({
  globals: { theme: "bands", ground: "aurora" },
  render: () => (
    <Panel>
      <SelectStates />
    </Panel>
  ),
});
export const Playground = meta.story({ args: { label: "Range", options: RANGES, placeholder: "Pick a range", helper: "", error: "" } });
