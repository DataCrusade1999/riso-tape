"use client";
import { useEffect, useRef } from "react";

const typing = (el: EventTarget | null) => {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || el.closest("input, textarea, select, [contenteditable='true'], [contenteditable='']") !== null;
};

/**
 * Opens the command bar on Ctrl K or Cmd K anywhere (stopping the browser's own use of it), and
 * on "/" when the user is not typing in a field. A key that something else has already used, such as
 * a code editor or a second command bar, is left alone.
 */
export function useCommandHotkey(onOpen: () => void): void {
  const ref = useRef(onOpen);
  ref.current = onOpen;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current();
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target)) {
        e.preventDefault();
        ref.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
