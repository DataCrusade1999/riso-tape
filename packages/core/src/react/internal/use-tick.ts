"use client";
import { useEffect, useState } from "react";
import { useMedia } from "./use-media";

/** Tick periods by tier (plan 3.0): desktop, phone, reduced motion, data saver. */
export const TICK_MS = { desktop: 500, phone: 1000, reduced: 5000, dataSaver: 30_000 } as const;

/** The tick period for this device: data saver, then reduced motion, then phone, then desktop. */
export function useTickPeriod(): number {
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const phone = useMedia("(max-width: 600px)");
  const saveData =
    typeof navigator !== "undefined" && (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (saveData) return TICK_MS.dataSaver;
  if (reduced) return TICK_MS.reduced;
  if (phone) return TICK_MS.phone;
  return TICK_MS.desktop;
}

/**
 * A counter that goes up once per `periodMs`, so a component makes one DOM update per tick
 * however fast its data arrives. Stops while the tab is hidden.
 */
export function useTick(periodMs: number): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let id: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (id === undefined) id = setInterval(() => setTick((t) => t + 1), periodMs);
    };
    const stop = () => {
      if (id !== undefined) clearInterval(id);
      id = undefined;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [periodMs]);
  return tick;
}
