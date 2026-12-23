"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Minimum time between two beats: at most two a second, under the 3 flashes a second limit (DESIGN.md 3.16). */
export const BEAT_MIN_GAP_MS = 500;

/**
 * Alternates "a" and "b" each time `reportKey` changes, so CSS can retrigger the beat by
 * switching between two identical keyframe names without remounting. Nothing on mount; a
 * change within BEAT_MIN_GAP_MS of the last beat is ignored, and so is one while `active` is false.
 * Pass the returned ref to the dot: it clears the beat once its animation has played, so a later
 * change of the motion preference (which swaps the keyframe names) cannot replay it.
 */
export function useBeat(reportKey: unknown, active = true): [beat: "a" | "b" | undefined, dotRef: (el: HTMLElement | null) => (() => void) | undefined] {
  const [beat, setBeat] = useState<"a" | "b" | undefined>(undefined);
  // The key seen at mount: compared, not counted, so StrictMode's replayed effect stays silent.
  const lastKey = useRef(reportKey);
  const last = useRef(Number.NEGATIVE_INFINITY);
  // Leaving the active state clears the beat, so coming back does not replay the last one:
  // only a new report beats again.
  useEffect(() => {
    if (!active) setBeat(undefined);
  }, [active]);
  useEffect(() => {
    if (Object.is(reportKey, lastKey.current)) return;
    lastKey.current = reportKey;
    if (!active) return;
    const now = Date.now();
    if (now - last.current < BEAT_MIN_GAP_MS) return;
    last.current = now;
    setBeat((b) => (b === "a" ? "b" : "a"));
  }, [reportKey, active]);
  // A native listener (a React 19 callback ref with cleanup): only the dot's own animation, not
  // its ::after ring, ends the beat.
  const dotRef = useCallback((el: HTMLElement | null) => {
    if (!el) return undefined;
    const end = (event: Event) => {
      if (event.target === el && !(event as AnimationEvent).pseudoElement) setBeat(undefined);
    };
    el.addEventListener("animationend", end);
    return () => el.removeEventListener("animationend", end);
  }, []);
  return [beat, dotRef];
}
