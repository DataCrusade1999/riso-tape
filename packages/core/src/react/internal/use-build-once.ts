"use client";
import { type RefObject, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Where a chart is in its one build (DESIGN.md 14.6, `styles/data-motion.css`):
 * - absent: server HTML and the first render, the final state with nothing moving;
 * - "wait": marks held at their start, off screen until the chart first shows;
 * - "run": the chart is on screen, so its marks build;
 * - "done": no build (it was already on screen in the server HTML, or there is no
 *   IntersectionObserver), but a change of data still tweens.
 * Only the CSS decides whether anything moves: Gazette alone, and never under reduced motion.
 */
export type BuildState = "wait" | "run" | "done";

const useIsoLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;
const noSubscribe = () => () => {};

function onScreen(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
}

/**
 * Builds a chart once, the first time it is on screen. Spread the result on the chart's root;
 * the marks inside carry `data-rt-motion`. The numbers are in the HTML before anything moves.
 * Internal for riso-tape's charts (#268 to #270), not exported.
 */
export function useBuildOnce<T extends Element>(): { ref: RefObject<T | null>; "data-rt-build": BuildState | undefined } {
  const ref = useRef<T>(null);
  // true while hydrating server HTML (which the reader may already have seen), false on a client mount.
  const hydrating = useSyncExternalStore(noSubscribe, () => false, () => true);
  const fromServer = useRef(hydrating);
  const [build, setBuild] = useState<BuildState | undefined>(undefined);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Already painted in full from the server and in view: building it again would flash.
    if (typeof IntersectionObserver !== "function" || (fromServer.current && onScreen(el))) {
      setBuild("done");
      return;
    }
    setBuild("wait");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      setBuild("run");
      io.disconnect();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return { ref, "data-rt-build": build };
}
