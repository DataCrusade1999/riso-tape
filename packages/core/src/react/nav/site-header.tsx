import type { ElementType, JSX, ReactNode } from "react";
import { BandStrip } from "../internal/band-strip";
import { cx } from "../internal/cx";
import { ExternalGlyph } from "../internal/external-glyph";
import type { NavItem } from "./nav-item";

export interface SiteHeaderProps {
  /** The site's name or logo. */
  wordmark: ReactNode;
  wordmarkHref: string;
  /** A frame round the wordmark (board B34): "line", "shadow" (the theme's hard shadow, which lifts on hover) or "label" (a stripe across the top, as on a tape's label). Default none. */
  wordmarkFrame?: "line" | "shadow" | "label";
  items: NavItem[];
  /** "center" puts the links in the middle: of the header from 900px, and of the space between the wordmark and `search` below it with phoneLinks="inline". Leave out `secondaryNav` then. Default "end". */
  linksAlign?: "end" | "center";
  /** Controls at the far right, passed as a node: a search (for example a client CommandBar button), or a few in a fragment. Below 900px they show only with phoneLinks="inline". */
  search?: ReactNode;
  /** A second navigation group between the wordmark and the links, such as a SegmentedNav, with a button beside it if you like (pass a fragment). It stays at every width. */
  secondaryNav?: ReactNode;
  /**
   * The links below 900px. "hidden" (default): pair the header with BottomBar. "stacked": they
   * stay, on their own row, for a site without a BottomBar. "inline": they stay beside the
   * wordmark with `search`, and `secondaryNav` takes a second row. It has room for two or three
   * short links and an icon button: give the rest `hideOnPhone` and put them in the Footer. Up to
   * 1279px a SegmentedNav in `secondaryNav` keeps its label for screen readers only, to stay on one row.
   */
  phoneLinks?: "hidden" | "stacked" | "inline";
  /**
   * Stays in view while the page scrolls, on a solid ground, on screens at least 500px high. Links to a
   * heading, and focus, stop below it. The header has to be a child of what scrolls past it, such as `body`:
   * it leaves with its parent.
   */
  sticky?: boolean;
  /** One of the package's grounds (css/grounds.css) for the header itself. For a `sticky` header on a page whose ground is a picture, which it can't repeat by itself. */
  ground?: string;
  /** The link component, such as next/link. Default "a". */
  linkComponent?: ElementType;
  className?: string;
}

/**
 * SiteHeader (DESIGN.md 3, plan 3.21): wordmark left, primary links right, search at the far
 * right, a 3px rule under the full width with the content aligned to the page's content box.
 * Below 900px only the wordmark shows; pair it with BottomBar there, which carries the primary
 * navigation on phones (exactly one "Primary" nav exists at any width), or keep the links with
 * phoneLinks="stacked" or "inline". `sticky` keeps it in view. `secondaryNav` holds a second group, which brings its own name. Server-safe.
 */
export function SiteHeader({
  wordmark,
  wordmarkHref,
  wordmarkFrame,
  items,
  linksAlign = "end",
  search,
  secondaryNav,
  phoneLinks = "hidden",
  sticky = false,
  ground,
  linkComponent: LinkTag = "a",
  className,
}: SiteHeaderProps): JSX.Element {
  return (
    <header
      className={cx("rt-site-header", className)}
      data-phone-links={phoneLinks === "hidden" ? undefined : phoneLinks}
      data-links={linksAlign === "center" ? "center" : undefined}
      data-sticky={sticky ? "" : undefined}
      data-rt-ground={ground}
    >
      <div className="rt-site-header__box">
        <LinkTag className="rt-site-header__wordmark" data-frame={wordmarkFrame} href={wordmarkHref}>
          {wordmarkFrame === "label" ? (
            <span className="rt-site-header__stripe" aria-hidden="true">
              <BandStrip />
            </span>
          ) : null}
          {wordmark}
        </LinkTag>
        {secondaryNav ? <div className="rt-site-header__secondary">{secondaryNav}</div> : null}
        <nav className="rt-site-header__nav" aria-label="Primary">
          <ul className="rt-site-header__list">
            {items.map((item) => (
              <li key={item.href} data-hide-on-phone={item.hideOnPhone ? "" : undefined}>
                {item.external ? (
                  <a className="rt-link" data-nav="" href={item.href} rel="noopener noreferrer" aria-current={item.current ? "page" : undefined}>
                    {item.label}
                    <ExternalGlyph />
                  </a>
                ) : (
                  <LinkTag className="rt-link" data-nav="" href={item.href} aria-current={item.current ? "page" : undefined}>
                    {item.label}
                  </LinkTag>
                )}
              </li>
            ))}
          </ul>
        </nav>
        {search ? <div className="rt-site-header__search">{search}</div> : null}
      </div>
    </header>
  );
}
