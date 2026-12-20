"use client";
import { type ElementType, type JSX, type ReactNode, useEffect, useState } from "react";
import { cx } from "../internal/cx";
import type { NavItem } from "./nav-item";

export interface BottomBarProps {
  /** One to four destinations (the type allows no more); with search that makes at most five slots. */
  items: [NavItem] | [NavItem, NavItem] | [NavItem, NavItem, NavItem] | [NavItem, NavItem, NavItem, NavItem];
  /** A fifth slot that opens search (for example a CommandBar). */
  search?: { onOpen: () => void; label?: string; icon?: ReactNode };
  /** The link component, such as next/link. Default "a". */
  linkComponent?: ElementType;
  className?: string;
}

const FALLBACK_THRESHOLD = 150;

/**
 * BottomBar (plan 3.21): the primary navigation below 900px, fixed to the bottom, 64px plus the
 * safe area, up to five equal slots with a glyph over an always-visible label. It hides while
 * the on-screen keyboard is up (the visual viewport shrinks by more than the
 * nav.bar-hide-keyboard-threshold token) and marks `body` with data-bottom-bar for toast
 * placement. Give the page `Page bottomBar` so content is never hidden under it. Client
 * component (visualViewport).
 */
export function BottomBar({ items, search, linkComponent: LinkTag = "a", className }: BottomBarProps): JSX.Element {
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    document.body.setAttribute("data-bottom-bar", "true");
    return () => document.body.removeAttribute("data-bottom-bar");
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--rt-component-nav-bar-hide-keyboard-threshold");
    const threshold = Number.parseFloat(raw) || FALLBACK_THRESHOLD;
    const check = () => setKeyboard(window.innerHeight - vv.height > threshold);
    check();
    vv.addEventListener("resize", check);
    return () => vv.removeEventListener("resize", check);
  }, []);

  return (
    <nav className={cx("rt-bottom-bar", className)} aria-label="Primary" hidden={keyboard || undefined}>
      <ul className="rt-bottom-bar__list">
        {items.map((item) => (
          <li key={item.href}>
            <LinkTag className="rt-bottom-bar__slot" href={item.href} aria-current={item.current ? "page" : undefined}>
              <span className="rt-bottom-bar__glyph" aria-hidden="true">
                {item.icon}
              </span>
              <span className="rt-bottom-bar__label">{item.label}</span>
            </LinkTag>
          </li>
        ))}
        {search ? (
          <li>
            <button type="button" className="rt-bottom-bar__slot" onClick={search.onOpen}>
              <span className="rt-bottom-bar__glyph" aria-hidden="true">
                {search.icon ?? (
                  <svg viewBox="0 0 24 24" focusable="false">
                    <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
                    <path d="m15 15 6 6" stroke="currentColor" strokeWidth="2.5" />
                  </svg>
                )}
              </span>
              <span className="rt-bottom-bar__label">{search.label ?? "Search"}</span>
            </button>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
