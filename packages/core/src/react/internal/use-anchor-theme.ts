"use client";
import { type RefObject, useCallback, useEffect, useRef } from "react";

const THEME = ["data-theme", "data-scheme", "data-rt-night", "data-rt-page"] as const;

/** Copies the theme of the section `anchor` sits in, unless the popup is inside that section already. */
function matchTheme(anchor: Element | null, popup: Element | null) {
  if (!anchor || !popup) return;
  const themed = anchor.closest("[data-theme]");
  const section = themed?.contains(popup) ? null : themed;
  for (const name of THEME) {
    const value = section?.getAttribute(name);
    if (value == null) popup.removeAttribute(name);
    else popup.setAttribute(name, value);
  }
}

/**
 * For a part that opens in a portal at the end of <body> but belongs to its trigger: a ref for the
 * popup that gives it the trigger's nearest theme (docs/tokens.md, "A theme on one section"). Set
 * as the popup mounts, so its first paint is right, and again when the caller renders.
 */
export function useAnchorTheme(anchor: RefObject<Element | null>): (popup: HTMLDivElement | null) => void {
  const popup = useRef<HTMLDivElement | null>(null);
  useEffect(() => matchTheme(anchor.current, popup.current));
  return useCallback(
    (el) => {
      popup.current = el;
      matchTheme(anchor.current, el);
    },
    [anchor],
  );
}
