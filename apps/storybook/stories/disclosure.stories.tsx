import { Disclosure, Link } from "@datacrusade1999/riso-tape/react";
import type { JSX } from "react";
import preview from "../.storybook/preview";

const body = (
  <>
    The block under its control. It pushes the page down and stays until it is closed. <Link href="#more">Read more</Link>
  </>
);

function Looks(): JSX.Element {
  return (
    <div style={{ display: "grid", gap: "var(--rt-space-24)", maxInlineSize: 560 }}>
      {(["row", "button", "link"] as const).map((look) => (
        <div key={look} style={{ display: "grid", gap: "var(--rt-space-12)" }}>
          <Disclosure look={look} summary={`Closed, ${look}`}>{body}</Disclosure>
          <Disclosure look={look} summary={`Open, ${look}`} open>{body}</Disclosure>
        </div>
      ))}
    </div>
  );
}

const meta = preview.meta({ title: "Components/Disclosure", component: Disclosure, parameters: { layout: "padded" }, args: { summary: "See the code", children: body } });

/** The three looks, closed and open. */
export const Overprint = meta.story({ render: () => <Looks /> });

/** Bands on Aurora. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Looks /> });

/** Gazette on lilac. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Looks /> });

/** Questions that share a `name`: opening one closes the others. */
export const Questions = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--rt-space-12)", maxInlineSize: 560 }}>
      {["Does it need React?", "Can I use one theme only?", "Is there a dark form?"].map((q, i) => (
        <Disclosure key={q} summary={q} name="questions" open={i === 0}>{body}</Disclosure>
      ))}
    </div>
  ),
});
