import type { ComponentProps, CSSProperties, JSX } from "react";
import { cx } from "../internal/cx";
import { type TrackMin, trackValue } from "./spans";

export interface WrapListProps extends ComponentProps<"ul"> {
  /**
   * Minimum item width: a track-min token ("counter" 200, "card" 340, "panel" 360, "tool" 400,
   * "log" 440, "chart" 480, "table" 480) or a width in px.
   */
  trackMin: TrackMin | number;
  /** Gap between items: "grid" follows the breakpoint gap (16 to 32px), a number is px. Default "grid". */
  gap?: "grid" | number;
}

/**
 * A list of equal items that wraps (DESIGN.md 2.10): each item grows from its track minimum,
 * and the last row stretches, so no row ends in a hole. Children should be li (WrapListItem).
 * Server-safe.
 */
export function WrapList({ trackMin, gap = "grid", className, style, ...rest }: WrapListProps): JSX.Element {
  const vars = {
    "--_track": trackValue(trackMin),
    ...(gap === "grid" ? {} : { "--_list-gap": `${gap}px` }),
  } as CSSProperties;
  // role="list": WebKit drops list semantics from a ul with list-style: none.
  return <ul role="list" {...rest} className={cx("rt-wrap-list", className)} style={{ ...vars, ...style }} />;
}

export type WrapListItemProps = ComponentProps<"li">;

/**
 * An item of WrapList. It is an inline-size container, so a card inside can switch to its
 * horizontal form with a container query when it spans two tracks. Server-safe.
 */
export function WrapListItem({ className, ...rest }: WrapListItemProps): JSX.Element {
  return <li {...rest} className={cx("rt-wrap-list__item", className)} />;
}
