import { Button, type ButtonVariant } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX } from "react";
import preview from "../.storybook/preview";

const VARIANTS: ButtonVariant[] = ["primary", "secondary", "deep", "ghost", "danger", "quiet-danger"];
const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--rt-space-24)", marginBlockEnd: "var(--rt-space-32)" };
const heading: CSSProperties = { margin: "0 0 var(--rt-space-12)", font: "800 18px/1.3 var(--rt-font-family-text)" };

const Copy = (): JSX.Element => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <rect x="6" y="6" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M3 13V3h10" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

function ButtonStates(): JSX.Element {
  return (
    <div>
      <h2 style={heading}>Variants</h2>
      <div style={row}>
        {VARIANTS.map((v) => (
          <Button key={v} variant={v} data-testid={`variant-${v}`}>
            {v === "quiet-danger" ? "Delete row" : v[0]!.toUpperCase() + v.slice(1)}
          </Button>
        ))}
      </div>
      <h2 style={heading}>Ghost hovers</h2>
      <div style={row}>
        <Button variant="ghost" data-testid="ghost-border">Dotted border</Button>
        <Button variant="ghost" ghostHover="fill" data-testid="ghost-fill">Sunk fill</Button>
        <Button variant="ghost" ghostHover="underline" data-testid="ghost-underline">Blue underline</Button>
      </div>
      <h2 style={heading}>Disabled</h2>
      <div style={row}>
        {VARIANTS.map((v) => (
          <Button key={v} variant={v} aria-disabled>
            {v}
          </Button>
        ))}
      </div>
      {/* Straight in a flex row: the reason must still sit under the button (#177). */}
      <div style={row}>
        <Button aria-disabled disabledReason="Fill in the address first" data-testid="disabled-reason">
          Send
        </Button>
        <Button>Cancel</Button>
      </div>
      <h2 style={heading}>Loading</h2>
      <div style={row}>
        <Button variant="primary" loading loadingLabel="Saving" data-testid="loading-bar">Save</Button>
        <Button loading loadingLabel="Saving" data-testid="loading-secondary">Save</Button>
        <Button variant="danger" loading loadingLabel="Deleting">Delete</Button>
        <Button variant="primary" loading loadingLabel="Saving" loader="steps" data-testid="loading-steps">Save</Button>
        <Button loading loadingLabel="Running" loader="reels" data-testid="loading-reels">Run</Button>
      </div>
      <h2 style={heading}>Icon and phone width</h2>
      <div style={row}>
        <Button variant="deep" icon={<Copy />}>Copy hostname</Button>
        <Button variant="primary" fullWidthOnPhone data-testid="full-phone">Continue</Button>
        <Button asChild variant="secondary">
          <a href="#top">A link as a button</a>
        </Button>
      </div>
    </div>
  );
}

/** Same button idle and loading, side by side, to show the width does not change. */
function WidthHoldDemo(): JSX.Element {
  return (
    <div style={row}>
      <Button variant="primary" loadingLabel="Saving" data-testid="idle">Save changes</Button>
      <Button variant="primary" loading loadingLabel="Saving" data-testid="busy">Save changes</Button>
      <Button loader="steps" loadingLabel="Saving" data-testid="idle-steps">Save changes</Button>
      <Button loader="steps" loading loadingLabel="Saving" data-testid="busy-steps">Save changes</Button>
      <Button loader="reels" loadingLabel="Running" data-testid="idle-reels">Run checks</Button>
      <Button loader="reels" loading loadingLabel="Running" data-testid="busy-reels">Run checks</Button>
    </div>
  );
}

const meta = preview.meta({ title: "Components/Button", component: Button, parameters: { layout: "padded" } });

export const States = meta.story({ render: () => <ButtonStates /> });
export const WidthHold = meta.story({ render: () => <WidthHoldDemo /> });

/** The dark theme (DESIGN.md 2.2, boards N4 and N5): Deploy is sky with a paper edge and a blue
 * shadow, and destructive is an outline in red with the red square. */
export const Dark = meta.story({ globals: { theme: "dark" }, render: () => <ButtonStates /> });

const Row = () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
    <Button variant="primary">Save</Button>
    <Button variant="deep">Deploy</Button>
    <Button variant="danger">Delete</Button>
  </div>
);
const section = { padding: 32, background: "var(--rt-color-surface-page)", color: "var(--rt-color-text-primary)" };
/** A theme on one section: dark on a light page, and `data-theme="light"` inside it. */
export const DarkSection = meta.story({
  render: () => (
    <>
      <Row />
      <section data-theme="dark" data-testid="dark" style={{ ...section, marginBlockStart: 24 }}>
        <Row />
        <section data-theme="light" data-testid="light" style={{ ...section, marginBlockStart: 24 }}>
          <Row />
        </section>
      </section>
    </>
  ),
});

/** Bands on Aurora (board B21): the loading bar is the band fill along the whole bottom edge. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <ButtonStates /> });

/** Gazette on lilac (board G5): carbon primary with the press-blue shadow, raised secondary, and
 * destructive on the red fill with a carbon triangle before the word. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <ButtonStates /> });

/** Dark Bands on Aurora night (DESIGN.md 13.6): Deploy is lilac with a bubblegum shadow, and
 * destructive is an outline in coral with the coral mark. */
export const BandsDark = meta.story({ globals: { theme: "bands-dark", ground: "aurora" }, render: () => <ButtonStates /> });

/** Dark Gazette on night lilac (DESIGN.md 14.10): raised-paper primary, light press-blue Deploy. */
export const GazetteDark = meta.story({ globals: { theme: "gazette-dark", ground: "gazette" }, render: () => <ButtonStates /> });
export const Playground = meta.story({
  args: { children: "Save", variant: "secondary", loading: false, loadingLabel: "Saving" },
});
