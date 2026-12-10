import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface ChipProps extends ComponentProps<"span"> {
  /** "public" solid navy (default); "outline" 2px deep outline (Sign in); "down" red fill, navy text and a navy square. */
  tone?: "public" | "outline" | "down";
  /** A decorative glyph before the word. Down always draws its square. */
  icon?: ReactNode;
}

/** Static tag (DESIGN.md 3.6, plan 3.7): 14px 700, not focusable, no role. Server-safe. */
export function Chip({ tone = "public", icon, className, children, ...rest }: ChipProps): JSX.Element {
  return (
    <span {...rest} className={cx("rt-chip", className)} data-tone={tone}>
      {tone === "down" ? <span className="rt-chip__square" aria-hidden="true" /> : null}
      {icon ? (
        <span className="rt-chip__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
