import type { JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface EmptyStateProps {
  /** What is missing: "No loops yet". */
  title: string;
  /** One sentence on why, or what to do. */
  body?: ReactNode;
  /** One primary Button. */
  action?: ReactNode;
  /** Heading level. Default "h2". */
  as?: "h2" | "h3";
  className?: string;
}

/** EmptyState (plan 3.20): a dot-field panel with a 2px dotted blue border. Server-safe. */
export function EmptyState({ title, body, action, as: Heading = "h2", className }: EmptyStateProps): JSX.Element {
  return (
    <section className={cx("rt-empty-state", className)} aria-label={title}>
      <Heading className="rt-empty-state__title">{title}</Heading>
      {body ? <div className="rt-empty-state__body">{body}</div> : null}
      {action ? <div className="rt-empty-state__action">{action}</div> : null}
    </section>
  );
}
