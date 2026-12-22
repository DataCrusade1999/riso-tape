import { Grid, GridItem, ToolCard, Tracklist, TracklistRow } from "@datacrusade1999/riso-tape/react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/ToolCard and Tracklist", parameters: { layout: "padded" } });

/** Cards in a Grid: live, paused, locked (still a link, to sign-in), error, loading; the wide one spans two tracks. */
export const Cards = meta.story({
  render: () => (
    <Grid>
      <GridItem span="wide" style={{ containerType: "inline-size" }}>
        <ToolCard title="DNS lookup" description="Every record for a domain, with the TTLs." href="#dns" status="live" />
      </GridItem>
      <GridItem span="third" style={{ containerType: "inline-size" }}>
        <ToolCard title="Ping" description="Round trips from three regions." href="#ping" status="paused" />
      </GridItem>
      <GridItem span="third" style={{ containerType: "inline-size" }}>
        <ToolCard title="Port scan" description="Open ports on a host you own." href="#sign-in" status="locked" />
      </GridItem>
      <GridItem span="third" style={{ containerType: "inline-size" }}>
        <ToolCard title="TLS check" description="Certificate chain and expiry." href="#tls" status="error" />
      </GridItem>
      <GridItem span="third" style={{ containerType: "inline-size" }}>
        <ToolCard title="Loading" description="" href="#" loading />
      </GridItem>
    </Grid>
  ),
});

/** A tracklist with the display face set by the page (--rt-display-font). */
export const List = meta.story({
  render: () => (
    <div style={{ ["--rt-display-font" as string]: "var(--rt-font-family-text)" }}>
      <Tracklist>
        <TracklistRow name="Loops" description="Background music that never repeats." href="#loops" status="live" fullWidth />
        <TracklistRow name="Ports" description="What a host leaves open." href="#sign-in" status="locked" fullWidth />
        <TracklistRow name="Headers" description="HTTP headers, explained." href="#headers" fullWidth />
      </Tracklist>
    </div>
  ),
});

/** A name longer than its row takes a second line; it never shrinks under 40px. */
export const LongNames = meta.story({
  render: () => (
    <div style={{ ["--rt-display-font" as string]: "var(--rt-font-family-text)" }}>
      <Tracklist>
        <TracklistRow name="Certificate expiry calendar" description="Every certificate and when it runs out." href="#calendar" />
        <TracklistRow name="Certificate expiry calendar" description="The same name in a full row." href="#calendar-full" fullWidth />
        <TracklistRow name="Internationalization" description="One long word." href="#words" />
      </Tracklist>
    </div>
  ),
});

export const Ordered = meta.story({
  render: () => (
    <Tracklist ordered rowHover="tint" style={{ maxWidth: 520 }}>
      <TracklistRow name="Loops" description="Side A" href="#a" index={1} />
      <TracklistRow name="Ports" description="Side A" href="#b" index={2} />
    </Tracklist>
  ),
});

export const Bands = meta.story({ globals: { theme: "bands" }, render: () => <ToolCard title="DNS lookup" description="Every record for a domain." href="#dns" status="live" /> });
