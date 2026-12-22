"use client";
import { type ComponentProps, type JSX, useId } from "react";
import { cx } from "../internal/cx";
import { type DataInk, type DataScreen, ScreenPattern, screenFill, screenId } from "./screens";

/** useId's characters are not all safe in url(#…); its letters and digits are unique enough. */
export const usePatternPrefix = (): string => `rt-ink-${useId().replace(/[^\w-]/g, "")}`;

type Inked = { slot: DataInk; screen?: DataScreen };
const screened = ({ slot, screen }: Inked) => slot === "other" || screen !== undefined;

/** The patterns a chart's own SVG needs, each once. */
export function ScreenDefs({ items, prefix }: { items: readonly Inked[]; prefix: string }): JSX.Element {
  const used = new Map(items.filter(screened).map((i) => [screenId(prefix, i.slot, i.screen), i]));
  return (
    <defs>
      {[...used].map(([id, i]) => (
        <ScreenPattern key={id} id={id} slot={i.slot} screen={i.screen} />
      ))}
    </defs>
  );
}

/** A block of data ink, solid or under its screen, the size of its box. Internal to the charts. */
export function Ink({ slot, screen, className, style, ...rest }: Omit<ComponentProps<"span">, "slot"> & Inked): JSX.Element {
  const prefix = usePatternPrefix();
  const on = screened({ slot, screen });
  return (
    <span {...rest} className={cx("rt-ink", className)} style={on ? style : { backgroundColor: screenFill(slot), ...style }}>
      {on ? (
        <svg aria-hidden="true" focusable="false">
          <ScreenDefs items={[{ slot, screen }]} prefix={prefix} />
          <rect width="100%" height="100%" style={{ fill: screenFill(slot, screen, prefix) }} />
        </svg>
      ) : null}
    </span>
  );
}
