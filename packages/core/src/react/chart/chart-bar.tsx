"use client";
import { Tooltip as RadixTooltip } from "radix-ui";
import { type CSSProperties, type JSX, memo, type NamedExoticComponent, useRef } from "react";
import { useAnchorTheme } from "../internal/use-anchor-theme";

/** Render counts per bar key, read by the tests to prove only changed bars re-render. */
export const barRenders: Map<number, number> = new Map();

export interface ChartBarProps {
  at: number;
  value: number | null;
  share?: number;
  yMax: number;
  active: boolean;
  /** "1,204 queries at 14:02:10" or "No report at 14:02:10". */
  text: string;
  tooltip: boolean;
  onHover: (at: number | null) => void;
}

/**
 * One bar: blue with a 2px top radius; the share overprints pink in the lower part; a gap is a
 * dotted ghost; a real zero is a 2px bar. Its own Radix Tooltip root, opened by hover or the
 * keyboard's active bar. Memoized: a tick re-renders only the bars whose props changed.
 */
export const ChartBar: NamedExoticComponent<ChartBarProps> = memo(function ChartBar({ at, value, share, yMax, active, text, tooltip, onHover }: ChartBarProps): JSX.Element {
  barRenders.set(at, (barRenders.get(at) ?? 0) + 1);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useAnchorTheme(trigger);
  const gap = value === null;
  const h = gap ? 100 : Math.min(100, Math.max(0, (value / yMax) * 100));
  const bar = (
    <span
      className="rt-chart__slot"
      data-gap={gap ? "" : undefined}
      data-zero={value === 0 ? "" : undefined}
      data-active={active ? "" : undefined}
      // Touch picks a bar by tapping it, not by passing over it (a scroll), and keeps it after the
      // finger lifts, until another tap, Esc, blur or a tap outside the chart.
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") onHover(at);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") onHover(null);
      }}
      onClick={() => onHover(at)}
    >
      <span className="rt-chart__bar" style={{ "--_h": `${h}%` } as CSSProperties}>
        {share !== undefined && !gap ? <span className="rt-chart__share" style={{ "--_s": `${Math.min(1, Math.max(0, share)) * 100}%` } as CSSProperties} /> : null}
      </span>
    </span>
  );
  if (!tooltip) return bar;
  return (
    <RadixTooltip.Root open={active}>
      <RadixTooltip.Trigger ref={trigger} asChild>{bar}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content ref={popup} className="rt-tooltip" side="top" sideOffset={8} collisionPadding={8}>
          {text}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
});
