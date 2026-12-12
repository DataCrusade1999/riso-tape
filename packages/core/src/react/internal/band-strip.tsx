import type { JSX } from "react";

/**
 * The five bands as solid segments (no gradient: component CSS bans them). Ten segments, two
 * runs of five, across 200% of the parent, so `run` can slide it by half and loop seamlessly.
 * Colours come from styles/band-strip.css: Bands' five in Bands, blue and pink in Overprint.
 */
export function BandStrip({ run = false }: { run?: boolean }): JSX.Element {
  return (
    <span className="rt-band-strip" data-run={run ? "" : undefined} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
