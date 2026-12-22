import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import type { DataInk, DataScreen } from "./screens";
import { Swatch } from "./swatch";

export interface LegendItem {
  /** The group's word. Every series has one; colour never stands alone. */
  label: ReactNode;
  /** Its ink slot, 1 to 8, "other" for the groups folded past the eighth, or the chart's "plain" inks. */
  slot: DataInk;
  /** A screen for a sub-group, which shares its family's ink (an ally, say). */
  screen?: DataScreen;
}

export interface LegendProps extends Omit<ComponentProps<"ul">, "children"> {
  /** One entry per series, in the order the chart draws them. */
  items: readonly LegendItem[];
}

/**
 * The key to a chart's groups (DESIGN.md 14.3, board G6): a swatch and a word per series, in a
 * row that wraps. Use one whenever a chart has two or more series and does not label them
 * directly. A plain list; name it (aria-label) when the page has more than one. Server-safe
 * (its swatches are client components).
 */
export function Legend({ items, className, ...rest }: LegendProps): JSX.Element {
  return (
    <ul {...rest} className={cx("rt-legend", className)}>
      {items.map((item, i) => (
        // Labels may repeat across slots, so the slot, screen and place make the key.
        <li key={`${item.slot}-${item.screen ?? "solid"}-${i}`} className="rt-legend__item">
          <Swatch slot={item.slot} screen={item.screen} />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
