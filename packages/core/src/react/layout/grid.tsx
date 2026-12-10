import type { ComponentProps, CSSProperties, JSX } from "react";
import { cx } from "../internal/cx";
import { type GridBreakpoint, type Span, spanVars } from "./spans";

export interface GridProps extends ComponentProps<"div"> {
  /** Element to render: "ul" or "ol" for a list of items (then use GridItem as="li"). Default "div". */
  as?: "div" | "ul" | "ol";
}

/**
 * The 12-column grid from 900px (one column below), with the gap growing per breakpoint
 * (16, 20, 24, 28, 32, 32px). Server-safe.
 */
export function Grid({ as: Tag = "div", className, ...rest }: GridProps): JSX.Element {
  const El = Tag as "div";
  // A list grid keeps its list role in WebKit, which drops it when list-style is none.
  return <El role={Tag === "div" ? undefined : "list"} {...rest} className={cx("rt-grid", className)} />;
}

export interface GridItemProps extends ComponentProps<"div"> {
  /**
   * Columns to span: a number or a named span (full 12, wide 8, main 7, side 5, rail 4,
   * third 4, quarter 3), or one per breakpoint ({ md: 12, lg: 6, xl: "main" }); a breakpoint
   * left out keeps the one below it. Below 900px the grid has one column and span is ignored.
   * Default 12.
   */
  span?: Span | Partial<Record<GridBreakpoint, Span>>;
  /** Column line to start at (1 to 12), from 900px. Default: the next free cell. */
  start?: number;
  /** Element to render. Default "div". */
  as?: "div" | "li" | "section" | "aside" | "article";
}

/** A cell of Grid. Spans are custom properties read by the CSS, so no JavaScript runs. Server-safe. */
export function GridItem({ span, start, as: Tag = "div", className, style, ...rest }: GridItemProps): JSX.Element {
  const El = Tag as "div";
  const vars = { ...spanVars(span), ...(start === undefined ? {} : { "--_start": start }) } as CSSProperties;
  return <El {...rest} className={cx("rt-grid__item", className)} style={{ ...vars, ...style }} />;
}
