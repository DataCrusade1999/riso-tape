import type { ElementType, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import { ExternalGlyph } from "../internal/external-glyph";

export interface FooterLink {
  label: string;
  href: string;
  /** Leaves the site: rel="noopener noreferrer" and the external glyph. */
  external?: boolean;
}

export interface FooterProps {
  wordmark: ReactNode;
  links: FooterLink[];
  /** A line under the links, such as a licence or copyright. */
  note?: ReactNode;
  /** The link component for internal links, such as next/link. Default "a". */
  linkComponent?: ElementType;
  className?: string;
}

/**
 * Footer (plan 3.21): a 3px rule above, the wordmark left and the links right, wrapping; on
 * phones the links stack into 48px rows. Server-safe.
 */
export function Footer({ wordmark, links, note, linkComponent: LinkTag = "a", className }: FooterProps): JSX.Element {
  return (
    <footer className={cx("rt-footer", className)}>
      <div className="rt-footer__box">
        <div className="rt-footer__wordmark">{wordmark}</div>
        <ul className="rt-footer__links">
          {links.map((link) => (
            <li key={link.href}>
              {link.external ? (
                <a className="rt-link" href={link.href} rel="noopener noreferrer">
                  {link.label}
                  <ExternalGlyph />
                </a>
              ) : (
                <LinkTag className="rt-link" href={link.href}>
                  {link.label}
                </LinkTag>
              )}
            </li>
          ))}
        </ul>
        {note ? <div className="rt-footer__note">{note}</div> : null}
      </div>
    </footer>
  );
}
