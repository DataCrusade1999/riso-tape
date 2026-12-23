"use client";
import { useRef } from "react";

type Handler = ((event: Event) => void) | undefined;

/**
 * For a dialog that its owner opens with `open`: Radix gives the focus back only to a Trigger, so without one
 * it would be lost. Remembers what had the focus as the dialog opened and gives it back as it closes. The
 * caller's own handlers run first and may prevent it.
 */
export function useReturnFocus(onOpen?: Handler, onClose?: Handler): { onOpenAutoFocus: (event: Event) => void; onCloseAutoFocus: (event: Event) => void } {
  const before = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (event) => {
      const el = document.activeElement;
      // Safari doesn't focus a button that is clicked; then the Trigger is left to Radix.
      before.current = el instanceof HTMLElement && el !== document.body ? el : null;
      onOpen?.(event);
    },
    onCloseAutoFocus: (event) => {
      onClose?.(event);
      // A press on a field beside a dialog that isn't modal closes it, and the reader is in that field now.
      const moved = document.activeElement !== null && document.activeElement !== document.body;
      if (event.defaultPrevented || moved || !before.current?.isConnected) return;
      event.preventDefault();
      before.current.focus();
    },
  };
}
