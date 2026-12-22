import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface DisclosureProps extends Omit<ComponentProps<"details">, "summary"> {
  /** The words on the control. They stay the same whether it is open or closed: the state is announced. */
  summary: ReactNode;
  /** The block that opens. */
  children: ReactNode;
  /**
   * Board B27. "row" (default): a framed row with a plus or a minus, joined to its block. "button": the
   * secondary button with a chevron. "link": underlined words with a chevron, the quietest.
   */
  look?: "row" | "button" | "link";
}

const Mark = ({ d, className }: { d: string; className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

/**
 * A control that opens the block under it (board B27), on the native `details` element: it works
 * before or without JavaScript, find-in-page opens it, and the browser announces its state. Pass
 * `open` to start open, `onToggle` to hear a change, and the same `name` to several so that opening
 * one closes the others. Server-safe.
 */
export function Disclosure({ summary, children, look = "row", className, ...rest }: DisclosureProps): JSX.Element {
  // A row is a surface of its own on a coloured ground, and so is the button look's block.
  return (
    <details {...rest} className={cx("rt-disclosure", className)} data-look={look} data-rt-ground-label={look === "row" ? "" : undefined}>
      <summary className={cx("rt-disclosure__summary", look === "button" && "rt-button")} data-variant={look === "button" ? "secondary" : undefined}>
        <span>{summary}</span>
        {look === "row" ? (
          <>
            <Mark className="rt-disclosure__mark rt-disclosure__mark--closed" d="M10 3v14M3 10h14" />
            <Mark className="rt-disclosure__mark rt-disclosure__mark--open" d="M3 10h14" />
          </>
        ) : (
          <Mark className="rt-disclosure__mark" d="M4 7l6 6 6-6" />
        )}
      </summary>
      <div className="rt-disclosure__body" data-rt-ground-label={look === "button" ? "" : undefined}>
        {children}
      </div>
    </details>
  );
}
