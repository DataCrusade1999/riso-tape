import type { JSX } from "react";

export type Status = "live" | "paused" | "down" | "stale" | "cached";

/** One glyph per status (DESIGN.md 3.6), so no status relies on colour. Decorative: the word carries the meaning. */
export function StatusGlyph({ status, className }: { status: Status; className: string }): JSX.Element {
  const common = { className, "data-glyph": status, viewBox: "0 0 14 14", "aria-hidden": true, focusable: false } as const;
  switch (status) {
    case "live":
      return (
        <svg {...common}>
          <circle className="rt-glyph-dot" cx="7" cy="7" r="5.5" strokeWidth="2" />
          {/* Bands (DESIGN.md 13.4) shows a tick on the teal fill instead of the dot; the CSS picks one. */}
          <path className="rt-glyph-tick" d="M2 7.5 5.5 11 12 3" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      );
    case "paused":
      return (
        <svg {...common}>
          <rect x="3" y="2" width="3" height="10" fill="currentColor" />
          <rect x="8" y="2" width="3" height="10" fill="currentColor" />
        </svg>
      );
    case "down":
      return (
        <svg {...common}>
          <rect x="2" y="2" width="10" height="10" fill="currentColor" />
        </svg>
      );
    case "stale":
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 7V3.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "cached":
      return (
        <svg {...common}>
          <ellipse cx="7" cy="4" rx="5" ry="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M2 4v3c0 1.1 2.2 2 5 2s5-.9 5-2V4M2 7v3c0 1.1 2.2 2 5 2s5-.9 5-2V7" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}
