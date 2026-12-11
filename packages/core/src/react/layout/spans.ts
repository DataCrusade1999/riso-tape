// Span and track lookups for the layout primitives. No directive: Server Components and
// client code can both import these.

/** Named spans from DESIGN.md 2.10, in columns of the 12-column grid. */
export const NAMED_SPANS = { full: 12, wide: 8, main: 7, side: 5, rail: 4, third: 4, quarter: 3 } as const;

export type NamedSpan = keyof typeof NAMED_SPANS;
export type Span = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | NamedSpan;
/** Grid breakpoints, from md (900px, where the 12 columns start) up. */
export type GridBreakpoint = "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
export const GRID_BREAKPOINTS: readonly GridBreakpoint[] = ["md", "lg", "xl", "2xl", "3xl", "4xl"];

/** Track minimums (DESIGN.md 2.10), each the name of its layout.track-min token. */
export const TRACK_MIN = {
  counter: "counter",
  card: "card",
  panel: "panel",
  tool: "tool-row",
  log: "log",
  chart: "chart",
  table: "table",
} as const;
export type TrackMin = keyof typeof TRACK_MIN;

export const spanColumns = (span: Span): number => (typeof span === "number" ? span : NAMED_SPANS[span]);

/**
 * Custom properties for a span: one span for every breakpoint, or one per breakpoint.
 * A breakpoint left out inherits the one below it (the CSS chains them), so
 * { md: 12, xl: 7 } is 12 at md and lg, 7 from xl.
 */
export function spanVars(span: Span | Partial<Record<GridBreakpoint, Span>> | undefined): Record<string, number> {
  if (span === undefined) return {};
  if (typeof span !== "object") return { "--_span-md": spanColumns(span) };
  const out: Record<string, number> = {};
  for (const bp of GRID_BREAKPOINTS) {
    const s = span[bp];
    if (s !== undefined) out[`--_span-${bp}`] = spanColumns(s);
  }
  return out;
}

/** The --_track value for a WrapList: a track-min token, or a width in px. */
export const trackValue = (track: TrackMin | number): string =>
  typeof track === "number" ? `${track}px` : `var(--rt-layout-track-min-${TRACK_MIN[track]})`;
