import type { ElementType, JSX } from "react";
import { cx } from "../internal/cx";
import { ExternalGlyph } from "../internal/external-glyph";
import { SegmentTick } from "../internal/segment-tick";
import type { NavItem } from "./nav-item";

export interface SegmentedNavProps {
  /** Names the navigation, and shows beside it unless `labelHidden`. */
  label: string;
  labelHidden?: boolean;
  /** A few related pages. Mark the one being shown with `current`. */
  items: readonly NavItem[];
  /** The link component, such as next/link. Default "a". */
  linkComponent?: ElementType;
  className?: string;
}

/**
 * SegmentedNav (DESIGN.md 14.8): SegmentedControl's look on links, for a few views that each have
 * their own page. The current page has the primary fill, aria-current="page" and a tick.
 * Server-safe.
 */
export function SegmentedNav({ label, labelHidden = false, items, linkComponent: LinkTag = "a", className }: SegmentedNavProps): JSX.Element {
  return (
    <nav className={cx("rt-segmented", className)} aria-label={label}>
      {labelHidden ? null : (
        <span className="rt-segmented__label" aria-hidden="true">
          {label}
        </span>
      )}
      <ul className="rt-segmented__row">
        {items.map((item) => {
          const inside = (
            <>
              {item.current ? <SegmentTick /> : null}
              {item.label}
            </>
          );
          const shared = { className: "rt-segmented__segment", href: item.href, "aria-current": item.current ? ("page" as const) : undefined };
          return (
            <li key={item.href}>
              {item.external ? (
                <a {...shared} rel="noopener noreferrer">
                  {inside}
                  <ExternalGlyph />
                </a>
              ) : (
                <LinkTag {...shared}>{inside}</LinkTag>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
