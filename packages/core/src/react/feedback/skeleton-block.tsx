import type { ComponentProps, CSSProperties, JSX } from "react";
import { cx } from "../internal/cx";

const size = (v: number | string | undefined) => (typeof v === "number" ? `${v}px` : v);

export interface SkeletonProps extends ComponentProps<"div"> {
  width?: number | string;
  height?: number | string;
  /** A large block: adds the dotted border. */
  large?: boolean;
}

/**
 * A placeholder block (plan 3.18): blue dots at 35% on a 6px grid that drift 6px over 900ms,
 * no gradient sweep. Decorative (aria-hidden); SkeletonRegion carries the loading state.
 * Server-safe.
 */
export function Skeleton({ width, height, large = false, className, style, ...rest }: SkeletonProps): JSX.Element {
  return (
    <div
      aria-hidden="true"
      {...rest}
      className={cx("rt-skeleton", className)}
      data-large={large ? "" : undefined}
      style={{ inlineSize: size(width), blockSize: size(height), ...style } as CSSProperties}
    />
  );
}
