import type { JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface OfflineBarProps {
  /** The time the shown data is from: "14:02". */
  since: string;
  /** The message. Default "You are offline. Showing data from {since}." */
  children?: ReactNode;
  className?: string;
}

/**
 * OfflineBar (plan 3.20): a persistent sunk-paper bar with the word and a hollow square. Above
 * the BottomBar on phones, never under it. A status region, so the change is announced once.
 * Server-safe.
 */
export function OfflineBar({ since, children, className }: OfflineBarProps): JSX.Element {
  return (
    <div role="status" className={cx("rt-offline-bar", className)}>
      <span className="rt-offline-bar__mark" aria-hidden="true" />
      <span>{children ?? `You are offline. Showing data from ${since}.`}</span>
    </div>
  );
}
