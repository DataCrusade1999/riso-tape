"use client";
import { type ComponentProps, type CSSProperties, type JSX, type ReactNode, useEffect, useRef, useState } from "react";
import { cx } from "../internal/cx";

export interface SkeletonProps extends ComponentProps<"div"> {
  width?: number | string;
  height?: number | string;
  /** A large block: adds the dotted border. */
  large?: boolean;
}

const size = (v: number | string | undefined) => (typeof v === "number" ? `${v}px` : v);

/**
 * A placeholder block (plan 3.18): blue dots at 35% on a 6px grid that drift 6px over 900ms,
 * no gradient sweep. Decorative (aria-hidden); SkeletonRegion carries the loading state.
 * Server-safe in itself; exported from the same client module as SkeletonRegion.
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

export interface SkeletonRegionProps extends Omit<ComponentProps<"div">, "children"> {
  loading: boolean;
  children: ReactNode;
  /** The skeleton layout, matched to the final box sizes. */
  fallback: ReactNode;
  /** Default 3000: shows "Still loading." */
  slowAfterMs?: number;
  /** Default 8000: adds "Your connection looks slow." */
  verySlowAfterMs?: number;
  /** Default 15000: calls onTimeout, so the page can switch to its error state. */
  errorAfterMs?: number;
  onTimeout?: () => void;
  /** Hidden status text while loading. Default "Loading". */
  loadingLabel?: string;
  /** Default "Still loading." */
  slowLabel?: string;
  /** Default "Your connection looks slow." */
  verySlowLabel?: string;
}

/**
 * Wraps content that loads (plan 3.18): while `loading` it shows `fallback` in an aria-busy box, with
 * a hidden "Loading" status, then after 3s "Still loading.", after 8s "Your connection looks
 * slow.", and after 15s calls onTimeout. The content fades in over 140ms. Client component.
 */
export function SkeletonRegion({
  loading,
  children,
  fallback,
  slowAfterMs = 3000,
  verySlowAfterMs = 8000,
  errorAfterMs = 15000,
  onTimeout,
  loadingLabel = "Loading",
  slowLabel = "Still loading.",
  verySlowLabel = "Your connection looks slow.",
  className,
  ...rest
}: SkeletonRegionProps): JSX.Element {
  const [stage, setStage] = useState(0);
  // The latest handler, read when the 15s timer fires: a new function on a rerender must neither
  // restart the clock nor be missed.
  const timeoutRef = useRef(onTimeout);
  timeoutRef.current = onTimeout;

  useEffect(() => {
    if (!loading) {
      setStage(0);
      return;
    }
    const timers = [
      setTimeout(() => setStage(1), slowAfterMs),
      setTimeout(() => setStage(2), verySlowAfterMs),
      setTimeout(() => timeoutRef.current?.(), errorAfterMs),
    ];
    return () => timers.forEach(clearTimeout);
  }, [loading, slowAfterMs, verySlowAfterMs, errorAfterMs]);

  return (
    <div {...rest} className={cx("rt-skeleton-region", className)}>
      {/* Outside the busy subtree, so the 3s and 8s messages are announced while loading. */}
      <span role="status" className={stage > 0 && loading ? "rt-skeleton-region__hint" : "rt-visually-hidden"}>
        {loading ? (stage === 0 ? loadingLabel : stage === 1 ? slowLabel : `${slowLabel} ${verySlowLabel}`) : ""}
      </span>
      <div className="rt-skeleton-region__body" aria-busy={loading || undefined}>
        {loading ? (
          <div className="rt-skeleton-region__fallback" aria-hidden="true">
            {fallback}
          </div>
        ) : (
          <div className="rt-skeleton-region__content">{children}</div>
        )}
      </div>
    </div>
  );
}
