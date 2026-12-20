import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

export interface PanelProps extends ComponentProps<"div"> {
  /**
   * The hard shadow (board B21). "theme" (default): one blue layer in Overprint, the two-layer
   * bubblegum and ultraviolet stack in Bands. "single": one layer in the theme's secondary
   * shadow colour (ultraviolet in Bands), for dense dashboards. "nested": a small navy shadow,
   * for a panel inside another panel.
   */
  shadow?: "theme" | "single" | "nested";
}

/**
 * A framed block of content: paper, a 3px navy border and a hard shadow (DESIGN.md 2.8, 13.4).
 * In Bands every block of content on an Aurora or other loud ground sits on one. A panel named
 * with aria-labelledby or aria-label becomes a region (a plain div cannot carry a name); an
 * unnamed panel stays a plain div. Server-safe.
 */
export function Panel({ shadow = "theme", className, role, ...rest }: PanelProps): JSX.Element {
  const named = Boolean(rest["aria-labelledby"] || rest["aria-label"]);
  return (
    <div
      {...rest}
      role={role ?? (named ? "region" : undefined)}
      className={cx("rt-panel", className)}
      data-shadow={shadow === "theme" ? undefined : shadow}
    />
  );
}
