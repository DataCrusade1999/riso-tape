import { Checkbox, Panel, RadioGroup, SegmentedControl, Switch, type SwitchLook } from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, type JSX, useState } from "react";
import preview from "../.storybook/preview";

const stack: CSSProperties = { display: "grid", gap: "var(--rt-space-24)", maxInlineSize: "520px" };
const grid: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "var(--rt-space-32)" };

const RANGES = [
  { value: "hour", label: "Last hour" },
  { value: "day", label: "Today", helper: "Since midnight, your time." },
  { value: "week", label: "Last 7 days" },
  { value: "custom", label: "Custom range", disabled: true },
];

function CheckStates(): JSX.Element {
  return (
    <div style={grid}>
      <div style={stack} data-testid="checkboxes">
        <Checkbox label="Off" data-testid="check-off" />
        <Checkbox label="On" defaultChecked data-testid="check-on" />
        <Checkbox label="Some tracks" checked="indeterminate" data-testid="check-mixed" />
        <Checkbox label="With helper" helper="Sent on Mondays." />
        <Checkbox label="I agree to the terms" required error="Tick this to go on." data-testid="check-error" />
        <Checkbox label="Disabled, off" disabled data-testid="check-disabled" />
        <Checkbox label="Disabled, on" disabled defaultChecked />
      </div>
      <div style={stack}>
        <RadioGroup legend="Range" options={RANGES} defaultValue="hour" helper="Applies to every chart." data-testid="radios" />
        <RadioGroup legend="Range" options={RANGES.slice(0, 3)} required error="Pick a range." />
      </div>
    </div>
  );
}

function SwitchColumn({ look }: { look: SwitchLook }): JSX.Element {
  return (
    <div style={stack} data-testid={`switches-${look}`}>
      <Switch look={look} label="Off" />
      <Switch look={look} label="On" defaultChecked />
      <Switch look={look} label="Disabled, off" disabled />
      <Switch look={look} label="Disabled, on" disabled defaultChecked />
    </div>
  );
}

function SwitchStates(): JSX.Element {
  return (
    <div style={grid}>
      <SwitchColumn look="square" />
      <SwitchColumn look="word" />
      <SwitchColumn look="glyph" />
    </div>
  );
}

/** A settings row: the switch acts at once; a promise makes it wait, and a failure leaves it as it was. */
function AsyncDemo(): JSX.Element {
  const [fail, setFail] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div style={stack}>
      <Switch
        label="Autoplay next loop"
        helper="Starts the next loop when one ends."
        data-testid="async"
        onCheckedChange={() =>
          new Promise<void>((resolve, reject) => {
            setMessage("");
            setTimeout(() => (fail ? reject(new Error("offline")) : resolve()), 1200);
          })
        }
        onError={() => setMessage("Couldn't save the setting. Try again.")}
      />
      <Checkbox label="Make the next save fail" checked={fail} onCheckedChange={(v) => setFail(v === true)} />
      <p role="status" style={{ margin: 0, minBlockSize: "1.5em" }}>
        {message}
      </p>
    </div>
  );
}

function Segments(): JSX.Element {
  return (
    <div style={stack} data-testid="segments">
      <SegmentedControl label="Show" options={[{ value: "votes", label: "Votes" }, { value: "seats", label: "Seats" }, { value: "change", label: "Change" }]} defaultValue="votes" />
      <SegmentedControl label="Range" labelHidden options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "year", label: "Year", disabled: true }]} defaultValue="week" />
    </div>
  );
}

const meta = preview.meta({ title: "Components/Form controls", component: Switch, parameters: { layout: "padded" } });

export const Checkboxes = meta.story({ render: () => <CheckStates /> });
export const Switches = meta.story({ render: () => <SwitchStates /> });
export const AsyncSwitch = meta.story({ render: () => <AsyncDemo /> });
/** Bands on Aurora (board B23 Bands): the gold sticker knob by default. */
export const BandsSwitches = meta.story({
  globals: { theme: "bands", ground: "aurora" },
  render: () => (
    <Panel>
      <SwitchStates />
    </Panel>
  ),
});
export const BandsCheckboxes = meta.story({
  globals: { theme: "bands", ground: "aurora" },
  render: () => (
    <Panel>
      <CheckStates />
    </Panel>
  ),
});
/** One row of segments: arrow keys choose, a tick marks the choice. */
export const SegmentedControls = meta.story({ render: () => <Segments /> });
