import type { ElementType, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import type { NavItem } from "./nav-item";

export interface SiteHeaderProps {
  /** The site's name or logo. */
  wordmark: ReactNode;
  wordmarkHref: string;
  items: NavItem[];
  /** A search control passed as a node (for example a client CommandBar button). */
  search?: ReactNode;
  /** The link component, such as next/link. Default "a". */
  linkComponent?: ElementType;
  className?: string;
}

/**
 * SiteHeader (DESIGN.md 3, plan 3.21): wordmark left, primary links right, search at the far
 * right, a 3px rule under the full width with the content aligned to the page's content box.
 * Below 900px only the wordmark shows; pair it with BottomBar there, which carries the primary
 * navigation on phones (exactly one "Primary" nav exists at any width). Server-safe.
 */
export function SiteHeader({ wordmark, wordmarkHref, items, search, linkComponent: LinkTag = "a", className }: SiteHeaderProps): JSX.Element {
  return (
    <header className={cx("rt-site-header", className)}>
      <div className="rt-site-header__box">
        <LinkTag className="rt-site-header__wordmark" href={wordmarkHref}>
          {wordmark}
        </LinkTag>
        <nav className="rt-site-header__nav" aria-label="Primary">
          <ul className="rt-site-header__list">
            {items.map((item) => (
              <li key={item.href}>
                <LinkTag className="rt-link" data-nav="" href={item.href} aria-current={item.current ? "page" : undefined}>
                  {item.label}
                </LinkTag>
              </li>
            ))}
          </ul>
        </nav>
        {search ? <div className="rt-site-header__search">{search}</div> : null}
      </div>
    </header>
  );
}
