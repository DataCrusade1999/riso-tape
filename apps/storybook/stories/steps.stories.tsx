import { CodeBlock, Steps } from "@datacrusade1999/riso-tape/react";
import type { JSX } from "react";
import preview from "../.storybook/preview";

const items = (caption = "Terminal") => [
  { title: "Install it", body: "One package, one stylesheet.", content: <CodeBlock caption={caption} code="npm install @datacrusade1999/riso-tape" /> },
  { title: "Pick a theme", body: "Set it on the page or on one section." },
  { title: "Print something", body: "Start with a button and a panel." },
];

function Looks(): JSX.Element {
  return (
    <div style={{ display: "grid", gap: "var(--rt-space-64)" }}>
      {(["filled", "track", "numeral"] as const).map((look) => (
        <Steps key={look} look={look} items={items(`Terminal, ${look}`)} aria-label={`Steps, ${look}`} />
      ))}
    </div>
  );
}

const meta = preview.meta({ title: "Components/Steps", component: Steps, parameters: { layout: "padded" }, args: { items: items() } });

/** The three looks. */
export const Overprint = meta.story({ render: () => <Looks /> });

/** Bands on Aurora. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Looks /> });

/** Gazette on lilac. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Looks /> });

/** A narrow list puts the content under the text, whatever the window's width. */
export const Narrow = meta.story({ render: () => <div style={{ maxInlineSize: 360 }}><Steps items={items()} /></div> });
