import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

export interface MeasureProps extends ComponentProps<"div"> {
  /** Reading measure in ch: 60, 64 or 68 (the ceiling). Default 68. */
  max?: 60 | 64 | 68;
}

/**
 * A prose column capped at a reading measure (DESIGN.md 2.10). It is a column, not a layout:
 * from 1120px pair it with a related side column in a Grid. Server-safe.
 */
export function Measure({ max = 68, className, ...rest }: MeasureProps): JSX.Element {
  return <div {...rest} className={cx("rt-measure", className)} data-max={max === 68 ? undefined : String(max)} />;
}
