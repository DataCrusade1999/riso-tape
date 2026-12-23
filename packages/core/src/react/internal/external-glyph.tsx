import type { JSX } from "react";

/** The 16px "leaves the site" arrow beside an external link. */
export const ExternalGlyph = (): JSX.Element => (
  <svg className="rt-link__external" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M9 2h5v5M14 2 7 9M12 10v4H2V4h4" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);
