import type { ComponentProps, CSSProperties, JSX } from "react";
import { cx } from "../internal/cx";

export interface CounterProps {
  label: string;
  /** null renders an en dash with `reason`. Zero is a real value. */
  value: number | null;
  /** Visible text beside the dash when value is null: "No reports". */
  reason?: string;
  /** Change as text: "+12 in the last minute". */
  delta?: string;
  /** Default Intl.NumberFormat("en"): fixed, so the server and the browser print the same text. Pass your own for another locale. */
  format?: (n: number) => string;
  /** Width reserved for the value, in ch, so digits roll without layout shift. */
  widthCh?: number;
  /** kpi: the text face at 32px 800, tabular. readout: Sixtyfour at the data sizes. */
  variant?: "kpi" | "readout";
  /** Readout size: data md 24px, lg 30px, xl 56px (smaller on phones, never under 20px). */
  size?: "md" | "lg" | "xl";
  className?: string;
}

// A fixed locale: the runtime default can differ between the server and the visitor, which breaks hydration.
const defaultFormat = new Intl.NumberFormat("en");

/**
 * Counter (plan 3.17): a `dt` label and a `dd` value, so put counters in a CounterGroup (a `dl`).
 * Changed digits roll over 300ms, transform only; the width is reserved with `widthCh`. Not a
 * live region. The readout is static (BLED 20, SCAN 0). Server-safe.
 */
export function Counter({ label, value, reason, delta, format = defaultFormat.format, widthCh, variant = "kpi", size = "md", className }: CounterProps): JSX.Element {
  const text = value === null ? null : format(value);
  return (
    <div className={cx("rt-counter", className)} data-variant={variant} data-size={variant === "readout" ? size : undefined}>
      <dt className="rt-counter__label">{label}</dt>
      <dd className="rt-counter__value" style={widthCh ? ({ "--_w": `${widthCh}ch` } as CSSProperties) : undefined}>
        {text === null ? (
          <>
            <span className="rt-counter__number">{"–"}</span>
            {reason ? <span className="rt-counter__reason">{reason}</span> : null}
          </>
        ) : (
          <span className="rt-counter__number">
            <span className="rt-visually-hidden">{text}</span>
            <span className="rt-counter__digits" aria-hidden="true">
              {Array.from(text).map((ch, i) =>
                ch >= "0" && ch <= "9" ? (
                  // Keyed from the right, so a digit keeps its column when the number grows.
                  <span key={`d${text.length - i}`} className="rt-counter__digit">
                    <span className="rt-counter__strip" style={{ "--_d": ch } as CSSProperties}>
                      0123456789
                    </span>
                    <span className="rt-counter__sizer">0</span>
                  </span>
                ) : (
                  <span key={`c${text.length - i}`}>{ch}</span>
                ),
              )}
            </span>
          </span>
        )}
        {delta ? <span className="rt-counter__delta">{delta}</span> : null}
      </dd>
    </div>
  );
}

/** A group of counters: a `dl` that wraps. */
export function CounterGroup({ className, ...rest }: ComponentProps<"dl">): JSX.Element {
  return <dl {...rest} className={cx("rt-counter-group", className)} />;
}
