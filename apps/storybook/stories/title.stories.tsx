import { Title } from "@datacrusade1999/riso-tape/react";
import type { JSX } from "react";
import preview from "../.storybook/preview";

const stack = { display: "grid", gap: "var(--rt-space-32)" } as const;

function Looks(): JSX.Element {
  return (
    <div style={stack}>
      <Title>Print it loud</Title>
      <Title as="h2" look="bright">Print it bright</Title>
      <Title as="h2" look="layered">Print it twice</Title>
      <Title as="h2" size="heading">A section heading</Title>
      <Title as="h2" size="heading" plain>One ink only</Title>
    </div>
  );
}

const meta = preview.meta({ title: "Components/Title", component: Title, parameters: { layout: "padded" }, args: { children: "Print it loud" } });

/** Every look, two sizes, and one ink. */
export const Overprint = meta.story({ render: () => <Looks /> });

/** Bands on Aurora: navy over bubblegum; bright is ultraviolet; layered prints gold and coral. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Looks /> });

/** Gazette: blackletter in one ink; bright is the condensed face; layered adds the one pink. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Looks /> });

/** On an overprint section the words are paper and the second ink lightens. */
export const OverprintSection = meta.story({
  globals: { theme: "overprint" },
  render: () => (
    <section data-rt-ground="overprint" style={{ padding: "var(--rt-space-32)" }}>
      <Title>Print it loud</Title>
    </section>
  ),
});
