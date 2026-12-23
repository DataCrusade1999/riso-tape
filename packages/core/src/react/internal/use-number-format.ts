"use client";
import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
const readerValue = new Intl.NumberFormat().format;
const stableValue = new Intl.NumberFormat("en-US").format;

/** false in the server's HTML and while hydrating it, true from then on. */
export const useHydrated = (): boolean => useSyncExternalStore(noSubscribe, () => true, () => false);

/**
 * Number text: the caller's format, or the reader's own. The server and the hydration render use a
 * fixed locale, so the text matches whatever locale each side runs in.
 */
export function useNumberFormat(format?: (n: number) => string): (n: number) => string {
  const hydrated = useHydrated();
  return format ?? (hydrated ? readerValue : stableValue);
}
