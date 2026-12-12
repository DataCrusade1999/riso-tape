"use client";
import { Progress } from "radix-ui";
import type { ComponentProps, CSSProperties, JSX } from "react";
import { cx } from "../internal/cx";

export interface ProgressBarProps extends Omit<ComponentProps<typeof Progress.Root>, "value" | "max"> {
  /** 0 to 100. null or undefined is indeterminate. */
  value?: number | null;
  /** Names the bar for assistive tech; shown above it. */
  label: string;
  /** Hide the label visually (it still names the bar). */
  hideLabel?: boolean;
  /** Determinate: prints the percent as text next to the bar. */
  showPercent?: boolean;
}

/**
 * ProgressBar (plan 3.18) on Radix Progress: 12px, a 2px blue border, 6px radius. Determinate
 * fills blue with a dither; indeterminate fills with blue dots drifting over 600ms (static under
 * reduced motion). Client component.
 */
export function ProgressBar({ value, label, hideLabel = false, showPercent = false, className, ...rest }: ProgressBarProps): JSX.Element {
  const known = typeof value === "number" && Number.isFinite(value);
  const pct = known ? Math.min(100, Math.max(0, Math.round(value))) : null;
  return (
    <div className={cx("rt-progress", className)} data-state={known ? "determinate" : "indeterminate"}>
      <span className={hideLabel ? "rt-visually-hidden" : "rt-progress__label"}>{label}</span>
      <div className="rt-progress__row">
        <Progress.Root {...rest} className="rt-progress__track" value={pct} max={100} aria-label={label}>
          <Progress.Indicator className="rt-progress__fill" style={known ? ({ "--_pct": `${pct}%` } as CSSProperties) : undefined} />
        </Progress.Root>
        {showPercent && known ? (
          <span className="rt-progress__pct" aria-hidden="true">
            {pct}%
          </span>
        ) : null}
      </div>
    </div>
  );
}
