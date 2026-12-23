import { CallToAction, type CallToActionLook, type CallToActionState } from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, type JSX, useEffect, useState } from "react";
import preview from "../.storybook/preview";

const LOOKS: CallToActionLook[] = ["lift", "nudge", "sheen", "slide", "arrow", "cycle", "split"];
const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--rt-space-40)", padding: "var(--rt-space-24)" };
const heading: CSSProperties = { margin: "0 0 var(--rt-space-12)", font: "800 18px/1.3 var(--rt-font-family-text)" };

function Looks(): JSX.Element {
  return (
    <div>
      <h2 style={heading}>Looks (B18)</h2>
      <div style={row}>
        {LOOKS.map((look) => (
          <CallToAction key={look} look={look} data-testid={`cta-${look}`}>
            {look === "lift" ? "Start free" : look}
          </CallToAction>
        ))}
      </div>
      <h2 style={heading}>Sticker and magenta</h2>
      <div style={row}>
        <CallToAction sticker="New" data-testid="cta-sticker">
          Start free
        </CallToAction>
        <CallToAction tone="magenta" sticker="Free">
          Get the kit
        </CallToAction>
        <CallToAction asChild>
          <a href="#signup">Sign up</a>
        </CallToAction>
      </div>
    </div>
  );
}

function Run(): JSX.Element {
  const [state, setState] = useState<CallToActionState>("idle");
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (state !== "loading") return;
    const id = setInterval(() => setProgress((p) => Math.min(100, p + 9)), 300);
    return () => clearInterval(id);
  }, [state]);
  useEffect(() => {
    if (progress >= 100) setState("done");
  }, [progress]);
  return (
    <div style={row}>
      <CallToAction
        sticker="New"
        state={state}
        progress={progress}
        loadingLabel="Setting up"
        doneLabel="You're in"
        onClick={() => {
          setProgress(0);
          setState("loading");
        }}
        data-testid="cta-run"
      >
        Start free
      </CallToAction>
      <CallToAction state="loading">Save</CallToAction>
      <CallToAction state="failed">Start free</CallToAction>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/CallToAction",
  component: CallToAction,
  parameters: { layout: "padded" },
  globals: { theme: "bands", ground: "aurora" },
});

/** Bands on Aurora: lift is the default; the other B18 looks are opt-in. */
export const Bands = meta.story({ render: () => <Looks /> });
/** B19: click to run idle, loading with a progress fill, then done. Unknown progress runs the bands; failed is coral with a triangle. */
export const Loading = meta.story({ render: () => <Run /> });
/** Overprint: the theme's fill and shadow roles, a blue and pink bar, no green. */
export const Overprint = meta.story({ globals: { theme: "overprint", ground: "none" }, render: () => <Looks /> });
/** The dark theme (DESIGN.md 2.2): a paper fill on pink and sky shadows. */
export const Dark = meta.story({ globals: { theme: "dark", ground: "none" }, render: () => <Looks /> });
/** Dark Bands on Aurora night (DESIGN.md 13.6): the same fills and layers, edged in paper. */
export const BandsDark = meta.story({ globals: { theme: "bands-dark", ground: "aurora" }, render: () => <Looks /> });
/** Dark Gazette (DESIGN.md 14.10): a raised-paper fill with one blue shadow layer. */
export const GazetteDark = meta.story({ globals: { theme: "gazette-dark", ground: "gazette" }, render: () => <Looks /> });
/** Gazette on lilac (DESIGN.md 14.1): the carbon primary with one 4px press-blue shadow layer. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Looks /> });
/** Gazette, the B19 run: the bar runs press blue and raised paper on the carbon fill. */
export const GazetteLoading = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Run /> });
/** Disabled: raised paper, disabled ink, a dashed border, no shadow or hover; it stays focusable. */
export const Disabled = meta.story({ args: { children: "Start free", look: "split", sticker: "New", disabled: true } });
export const Playground = meta.story({ args: { children: "Start free", look: "lift", sticker: "New" } });
