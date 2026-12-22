import type { JSX, ReactNode } from "react";

export interface CellBarProps {
  value: number;
  /** The value of a full bar: the column's highest. */
  max: number;
  /** The number, as text: it is what is read. */
  children: ReactNode;
}

/**
 * A bar beside a number in a table cell (DESIGN.md 14.8, board G7): a size, not a group, so it takes
 * no data ink. Drawn for the eye only. Server-safe.
 */
export function CellBar({ value, max, children }: CellBarProps): JSX.Element {
  return (
    <span className="rt-cell-bar">
      <span className="rt-cell-bar__track" aria-hidden="true">
        {value > 0 && max > 0 ? <span style={{ inlineSize: `${Math.min(1, value / max) * 100}%` }} /> : null}
      </span>
      {children}
    </span>
  );
}
