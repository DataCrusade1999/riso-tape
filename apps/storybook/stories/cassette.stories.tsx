import { Cassette } from "@datacrusade1999/riso-tape/react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/Cassette", parameters: { layout: "padded" } });

/** Idle reels; it scales with its column (260 to 760px). */
export const Idle = meta.story({ render: () => <Cassette name="Mixtape" /> });
export const Live = meta.story({ render: () => <Cassette name="Live feed" reels="live" /> });
export const Off = meta.story({ render: () => <Cassette name="Mixtape" reels="off" /> });
export const Empty = meta.story({ render: () => <Cassette name="Mixtape" state="empty" /> });
/** Inside a link marked data-cassette-link: hover or focus the link and the reels speed up. */
export const Linked = meta.story({
  render: () => (
    <a href="#tape" data-cassette-link="" style={{ display: "block", maxWidth: 520 }}>
      <Cassette name="Side A" />
      <span>Play side A</span>
    </a>
  ),
});
/** Several widths keep the 520:330 ratio. */
export const Scales = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: 24 }}>
      {[260, 400, 520, 760].map((w) => (
        <div key={w} style={{ width: w }}>
          <Cassette name="Mixtape" reels="off" />
        </div>
      ))}
    </div>
  ),
});

/** Bands (DESIGN.md 13.1): an ultraviolet shell, bubblegum band and ghost, gold tape, gold strokes on the shell. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Cassette name="Mixtape" /> });
/** Bands, opt-in `variant="alt"`: a bubblegum shell, ultraviolet band and tape, navy strokes. */
export const BandsAlt = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Cassette name="Mixtape" variant="alt" /> });
/** The dark theme, opt-in `variant="alt"` (board N2): a night shell edged in paper, with pink tape. */
export const DarkAlt = meta.story({ globals: { theme: "dark" }, render: () => <Cassette name="Mixtape" variant="alt" /> });
/** Gazette (DESIGN.md 14.1): a carbon shell, press-blue band and ghost, raised-paper label and window, sunk-paper tape. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Cassette name="Mixtape" /> });
/** Gazette, opt-in `variant="alt"`: a sunk-paper shell in a carbon frame, a carbon window, press-blue tape. */
export const GazetteAlt = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Cassette name="Mixtape" variant="alt" /> });
/** Gazette, no tape: "No tape" in carbon on the raised window. */
export const GazetteEmpty = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Cassette name="Mixtape" state="empty" /> });
