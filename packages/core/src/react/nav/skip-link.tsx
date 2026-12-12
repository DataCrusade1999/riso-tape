import type { JSX, ReactNode } from "react";

export interface SkipLinkProps {
  /** The id of the main content (usually the `main` element). */
  targetId: string;
  /** Default "Skip to content". */
  children?: ReactNode;
}

/**
 * The first tab stop on a page (plan 3.21): hidden until focused, then shown on top of
 * everything (z skip-link) at the top start corner. Put it first in `body`. Server-safe.
 */
export function SkipLink({ targetId, children = "Skip to content" }: SkipLinkProps): JSX.Element {
  return (
    <a className="rt-skip-link" href={`#${targetId}`}>
      {children}
    </a>
  );
}
