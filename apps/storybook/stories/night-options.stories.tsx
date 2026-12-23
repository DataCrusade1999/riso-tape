import { Button, Link, Panel, ProgressBar, StatusBadge, TextField } from "@datacrusade1999/riso-tape/react";
import type { JSX } from "react";
import preview from "../.storybook/preview";

type Attributes = Record<`data-${string}`, string>;

const PAGE = { background: "var(--rt-color-surface-page)", color: "var(--rt-color-text-primary)", padding: "var(--rt-space-24)" };

function Buttons(): JSX.Element {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--rt-space-16)" }}>
      <Button variant="primary">Save changes</Button>
      <Button variant="secondary">Export</Button>
      <Button variant="deep">Deploy</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete</Button>
    </div>
  );
}

/** The same parts on each background: one section per value of data-rt-night (or data-rt-page). */
function Nights({ theme, attribute = "data-rt-night", names }: { theme: Attributes; attribute?: `data-${string}`; names: string[] }): JSX.Element {
  return (
    <>
      {names.map((name) => (
        <section key={name} {...theme} {...{ [attribute]: name }} aria-label={name} data-testid={name} style={PAGE}>
          <Panel>
            <div style={{ display: "grid", gap: "var(--rt-space-16)", justifyItems: "start" }}>
              <h2 style={{ margin: 0, fontSize: 24 }}>{name}</h2>
              <p style={{ margin: 0 }}>
                Words, <span style={{ color: "var(--rt-color-text-secondary)" }}>quieter words</span> and <Link href="#docs">a link</Link>.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--rt-space-8)" }}>
                <StatusBadge status="live" />
                <StatusBadge status="down" />
                <StatusBadge status="paused" />
              </div>
              <TextField label="Email" placeholder="you@example.com" />
              <ProgressBar label="Upload" value={62} />
              <Buttons />
            </div>
          </Panel>
        </section>
      ))}
    </>
  );
}

/** Button looks: one section per attribute, on the theme's default background. */
function Looks({ theme, looks }: { theme: Attributes; looks: Attributes[] }): JSX.Element {
  return (
    <>
      {looks.map((look) => {
        const name = Object.entries(look).map((pair) => pair.join(" ")).join(", ");
        return (
          <section key={name} {...theme} {...look} aria-label={name} data-testid={name} style={PAGE}>
            <p style={{ marginBlock: "0 var(--rt-space-16)" }}>
              <code>{name}</code>
            </p>
            <Buttons />
          </section>
        );
      })}
    </>
  );
}

const DARK = { "data-theme": "dark" };
const BANDS = { "data-theme": "bands", "data-scheme": "dark" };
const GAZETTE = { "data-theme": "gazette", "data-scheme": "dark" };

const meta = preview.meta({ title: "Tokens/Night options", component: Nights, args: { theme: DARK, names: [] } });

/** Overprint's eleven other dark backgrounds (DESIGN.md 2.2, boards N3 and N10). */
export const OverprintBackgrounds = meta.story({ args: { theme: DARK, names: ["navy-ink", "black-card", "charcoal", "deep-blue", "plum", "electric-ultramarine", "orchid-ink", "royal-violet", "burnt-umber", "oxblood-ink", "lacquer-vermilion"] } });

/** Dark Bands on a flat page (13.6, boards N6 and N11). */
export const BandsBackgrounds = meta.story({ args: { theme: BANDS, names: ["ultraviolet", "berry", "violet-blue", "club-fuchsia", "strobe-blue", "arcade-cobalt", "abyssal-teal", "pine-velvet", "acid-chartreuse", "cassette-amber", "carnival-vermilion", "crimson-vinyl"] } });

/** Dark Gazette's nine others (14.10, boards N7 and N12). */
export const GazetteBackgrounds = meta.story({ args: { theme: GAZETTE, names: ["mulberry", "deep-teal", "carbon", "night-lilac", "brass-ledger", "prussian-ledger", "mahogany-folio", "aubergine-file", "carmine-archive"] } });

/** Gazette's other light pages (14.2, board N12). In the dark each brings its partner. */
export const GazettePages = meta.story({ args: { theme: { "data-theme": "gazette" }, attribute: "data-rt-page", names: ["lilac", "citron", "blueprint-aqua", "tangerine", "orchid-stamp", "peony", "pistachio"] } });

/** The deep and destructive looks not picked as defaults (board N4). */
export const OverprintButtons = meta.story({
  render: () => (
    <Looks
      theme={DARK}
      looks={[{ "data-rt-night-deep": "deep" }, { "data-rt-night-deep": "sky" }, { "data-rt-night-danger": "red" }, { "data-rt-night-danger": "coral" }]}
    />
  ),
});

/** Ghost buttons with only the dotted edge, or only the fill. */
export const BandsGhosts = meta.story({ render: () => <Looks theme={BANDS} looks={[{ "data-rt-night-ghost": "dots" }, { "data-rt-night-ghost": "fill" }]} /> });
