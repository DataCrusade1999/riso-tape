"use client";
import { type ComponentProps, type JSX, useId } from "react";
import { cx } from "../internal/cx";
import { type DataScreen, type DataSlot, ScreenPattern, screenFill } from "./screens";

export interface SwatchProps extends Omit<ComponentProps<"svg">, "children" | "slot"> {
  /** The ink slot, 1 to 8, or "other" for the groups past the eighth (carbon dots). */
  slot: DataSlot | "other";
  /** A screen over the slot's ink, for a sub-group of its family. Ignored for "other". */
  screen?: DataScreen;
}

/**
 * A data ink as a 16px key (DESIGN.md 14.3, board G6): a 14px square with a 2px radius and a 1px
 * border in the theme's strong border ink, filled solid, screened or with Other's dots. Its screen
 * is drawn inside it, so it needs no PatternDefs. Decorative: always pair it with the group's word,
 * as Legend does. Client: the screen's id comes from useId, so two swatches never share one.
 */
export function Swatch({ slot, screen, className, ...rest }: SwatchProps): JSX.Element {
  // useId's characters are not all safe in url(#…); its letters and digits are unique enough.
  const id = `rt-swatch-${useId().replace(/[^\w-]/g, "")}`;
  const screened = slot === "other" || screen !== undefined;
  return (
    <svg
      {...rest}
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      className={cx("rt-swatch", className)}
      data-slot={slot}
      data-screen={slot === "other" ? undefined : screen}
    >
      {screened ? (
        <defs>
          <ScreenPattern id={id} slot={slot} screen={screen} />
        </defs>
      ) : null}
      <rect x={1} y={1} width={14} height={14} rx={2} className="rt-swatch__chip" style={{ fill: screened ? `url(#${id})` : screenFill(slot) }} />
    </svg>
  );
}
