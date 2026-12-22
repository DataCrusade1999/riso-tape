import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface SourceLineProps extends ComponentProps<"div"> {
  /** Who published the numbers, and which set. */
  source: ReactNode;
  /** When they were counted or last changed, as you want it read. */
  updated?: ReactNode;
  /** The version of the data behind the chart. */
  version?: ReactNode;
  /** Links after the line: the method, a way to report a problem. */
  children?: ReactNode;
  /** Defaults "Source", "Updated" and "Data version". */
  sourceLabel?: string;
  updatedLabel?: string;
  versionLabel?: string;
}

/** A zero counts: data versions start there. */
const given = (x: ReactNode) => x != null && x !== "" && typeof x !== "boolean";

/**
 * Where a chart's or a table's numbers came from (DESIGN.md 14.8, board G8). Every one ends with it:
 * pass it as a chart's `note`, or place it under a table. Server-safe.
 */
export function SourceLine({
  source,
  updated,
  version,
  children,
  sourceLabel = "Source",
  updatedLabel = "Updated",
  versionLabel = "Data version",
  className,
  ...rest
}: SourceLineProps): JSX.Element {
  return (
    <div {...rest} className={cx("rt-source", className)}>
      <p className="rt-source__text">
        {sourceLabel}: {source}.{given(updated) ? <> {updatedLabel} {updated}.</> : null}
        {given(version) ? <> {versionLabel} {version}.</> : null}
      </p>
      {children}
    </div>
  );
}
