import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";
import { DATA_SCREENS, DATA_SLOTS, ScreenPattern, screenId } from "./screens";

export interface PatternDefsProps extends Omit<ComponentProps<"svg">, "children"> {
  /** Prefix of every pattern id; give each PatternDefs on a page its own. Default "rt-screen". */
  prefix?: string;
}

/**
 * The data screens as SVG patterns (DESIGN.md 14.3 and 14.9, board G6): for each of the eight
 * slots and the two plain chart inks a hatch at 45°, a back hatch at 135°, a cross and a dot screen, on raised paper, from the
 * `pattern` tokens; and Other, carbon dots on raised paper. Hatches are SVG because component CSS
 * has no linear gradients. Render it once in the page or the chart, then fill marks with
 * `screenFill(slot, screen, prefix)`. A screen shares its family's word in the legend, and marks
 * under 12px use solids only. A zero-size, hidden SVG. Server-safe.
 */
export function PatternDefs({ prefix = "rt-screen", className, ...rest }: PatternDefsProps): JSX.Element {
  return (
    <svg {...rest} aria-hidden="true" focusable="false" width={0} height={0} className={cx("rt-pattern-defs", className)}>
      <defs>
        {([...DATA_SLOTS, "plain", "plain-2"] as const).flatMap((slot) => DATA_SCREENS.map((screen) => <ScreenPattern key={`${slot}-${screen}`} id={screenId(prefix, slot, screen)} slot={slot} screen={screen} />))}
        <ScreenPattern id={screenId(prefix, "other")} slot="other" />
      </defs>
    </svg>
  );
}
