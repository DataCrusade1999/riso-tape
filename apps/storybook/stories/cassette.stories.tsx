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
