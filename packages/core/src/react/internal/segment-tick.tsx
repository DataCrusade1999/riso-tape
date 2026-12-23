import type { JSX } from "react";

/** The tick beside the chosen segment's word, so the choice never rests on colour alone. */
export const SegmentTick = (): JSX.Element => (
  <svg className="rt-segmented__tick" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);
