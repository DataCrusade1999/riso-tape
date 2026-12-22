import type { JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import { NoData } from "./no-data";

/** The words of a ramp's five steps, lowest first. */
export type RampSteps = readonly [string, string, string, string, string];

export interface RampKeyProps {
  /** What the ramp measures: "Winning margin". */
  title: ReactNode;
  /** "margin" runs from light to dark; "swing" from one side, through no change, to the other. */
  ramp: "margin" | "swing";
  steps: RampSteps;
  /** The key for places with no number, outside the ramp: "Not counted". */
  noDataLabel?: ReactNode;
  className?: string;
}

/**
 * The key to a ramp (DESIGN.md 14.3, board G6): five steps with their words on them, a triangle for
 * the side of a swing, and no data as a mark of its own. Server-safe.
 */
export function RampKey({ title, ramp, steps, noDataLabel, className }: RampKeyProps): JSX.Element {
  return (
    <div className={cx("rt-ramp", className)}>
      <p className="rt-ramp__title">{title}</p>
      <ol className="rt-ramp__steps">
        {steps.map((step, i) => (
          <li key={i} style={{ backgroundColor: `var(--rt-color-data-${ramp}-${i + 1})`, color: `var(--rt-color-data-on-${ramp}-${i + 1})` }}>
            {ramp === "swing" && i !== 2 ? (
              <svg viewBox="0 0 10 8" aria-hidden="true" focusable="false">
                <path d={i < 2 ? "M0 0h10L5 8z" : "M5 0l5 8H0z"} fill="currentColor" />
              </svg>
            ) : null}
            {step}
          </li>
        ))}
      </ol>
      {noDataLabel ? <NoData>{noDataLabel}</NoData> : null}
    </div>
  );
}
