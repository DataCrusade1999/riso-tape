import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

/**
 * The no-data mark (DESIGN.md 14.8, board G8): a dotted chip that says in words why there is no
 * number ("Not counted", "Not published"). Missing data is never drawn as zero. Server-safe.
 */
export function NoData({ className, ...rest }: ComponentProps<"span">): JSX.Element {
  return <span {...rest} className={cx("rt-no-data", className)} />;
}
