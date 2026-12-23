import { CodeBlock, CopyButton } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX } from "react";
import preview from "../.storybook/preview";

const stack: CSSProperties = { display: "grid", gap: "var(--rt-space-32)", maxWidth: 720 };

const INSTALL = "npm install @example/riso-tape";
const SNIPPET = `import { Button } from "@example/riso-tape/react";

export function Save() {
  return <Button variant="primary">Save the loop</Button>;
}`;
const LONG = "npm install @example/riso-tape @example/riso-tape-extras --save-exact --legacy-peer-deps --registry https://registry.example.com/with/a/long/path";

function Both(): JSX.Element {
  return (
    <div style={stack}>
      <CodeBlock caption="Install" code={INSTALL} />
      <CodeBlock caption="Use" code={SNIPPET} />
      <CodeBlock code={INSTALL} />
    </div>
  );
}

function BothAlt(): JSX.Element {
  return (
    <div style={stack}>
      <CodeBlock variant="alt" caption="Install" code={INSTALL} />
      <CodeBlock variant="alt" caption="Use" code={SNIPPET} />
      <CodeBlock variant="alt" code={INSTALL} />
    </div>
  );
}

const meta = preview.meta({ title: "Components/CodeBlock", component: CodeBlock, parameters: { layout: "padded" } });

/** Option 1, the label bar: a caption bar and a sunk well, with the copy button as the bar's end cap. A block with no caption is one row (an install command). */
export const Default = meta.story({ render: () => <Both /> });
/** Option 2, the inked plate (`variant="alt"`), opt-in. */
export const Alt = meta.story({ render: () => <BothAlt /> });
/** Long lines scroll sideways inside the well; the well takes focus so the keyboard can scroll it. */
export const LongLines = meta.story({
  render: () => (
    <div style={stack}>
      <CodeBlock caption="Install" code={LONG} />
      <CodeBlock code={LONG} />
    </div>
  ),
});
/** `wrap`: long lines wrap, so a phone shows the whole command. For a command, not for code. */
export const Wrapped = meta.story({
  render: () => (
    <div style={{ ...stack, maxWidth: 288 }}>
      <CodeBlock code={INSTALL} wrap />
      <CodeBlock caption="Install" code={LONG} wrap />
    </div>
  ),
});
/** The button alone. Without `selectRef` its Select state (no clipboard) has nothing to select, so pass one when the text is on the page. */
export const CopyAlone = meta.story({
  render: () => (
    <div style={{ display: "flex", gap: "var(--rt-space-16)", flexWrap: "wrap" }}>
      <CopyButton text={INSTALL} />
      <CopyButton text={INSTALL} label="Copy command" copiedLabel="Copied" />
    </div>
  ),
});

/** Bands: the strip is the five band inks; a teal Copied with a navy word; a magenta hover bar. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Both /> });
/** Bands, `variant="alt"`: a navy plate, a bubblegum and ultraviolet shadow. */
export const BandsAlt = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <BothAlt /> });
/** Gazette: no strip, a carbon frame and rule, a press-blue hover bar, a carbon Copied. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Both /> });
/** Gazette, `variant="alt"`: a flat carbon plate. */
export const GazetteAlt = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <BothAlt /> });
