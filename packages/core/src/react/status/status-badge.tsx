import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import { type Status, StatusGlyph } from "./glyphs";

export type { Status };

export const STATUS_WORDS: Readonly<Record<Status, string>> = {
  live: "Live",
  paused: "Paused",
  down: "Down",
  stale: "Stale",
  cached: "Cached",
};

export interface StatusBadgeProps extends ComponentProps<"span"> {
  status: Status;
  /** The word. Default "Live", "Paused", "Down", "Stale" or "Cached"; Stale takes a suffix, such as "Stale, 3 min". */
  label?: string;
  /** "badge" 18px 800 for statuses (default); "chip" 14px 700 to sit among tags. */
  size?: "badge" | "chip";
  /** Replaces the glyph (LiveStatusBadge passes the beating dot). */
  glyph?: ReactNode;
  /**
   * The sticker form (board B21): tilted a few degrees with a hard shadow, for launch and
   * onboarding pages, not dashboards. Still: it never moves. Default false.
   */
  sticker?: boolean;
}

/**
 * Status badge (DESIGN.md 3.6, plan 3.8): a word, a glyph and a border style per status, so
 * none relies on colour. Static and server-safe: no role. For a badge that changes live, use
 * LiveStatusBadge.
 */
export function StatusBadge({ status, label, size = "badge", glyph, sticker = false, className, ...rest }: StatusBadgeProps): JSX.Element {
  return (
    <span {...rest} className={cx("rt-status", className)} data-status={status} data-size={size} data-sticker={sticker ? "" : undefined}>
      {glyph ?? <StatusGlyph status={status} className="rt-status__glyph" />}
      <span className="rt-status__word">{label ?? STATUS_WORDS[status]}</span>
    </span>
  );
}
