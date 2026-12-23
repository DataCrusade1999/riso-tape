import type { ReactNode } from "react";

/** A navigation destination (DESIGN.md 10.1: items, titles and links arrive as props). */
export interface NavItem {
  label: string;
  href: string;
  /** A 24px glyph, shown in the BottomBar over the label. Decorative: the label names the item. */
  icon?: ReactNode;
  /** The current page: aria-current="page", weight 800, the current marker. */
  current?: boolean;
  /** Leaves the site: rel="noopener noreferrer" and the external glyph (SiteHeader and SegmentedNav). */
  external?: boolean;
  /** SiteHeader leaves it out below 900px, for a link the Footer has too. */
  hideOnPhone?: boolean;
}
