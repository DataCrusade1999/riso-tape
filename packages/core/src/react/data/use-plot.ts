"use client";
import { type KeyboardEvent, type PointerEvent, useState } from "react";

export interface Plot {
  /** The mark the keys or the pointer is on. */
  active: number | null;
  /** The same, only when the keys reached it. */
  announced: number | null;
  point: (index: number) => void;
  props: {
    role: "group";
    tabIndex: 0;
    onKeyDown: (e: KeyboardEvent) => void;
    onBlur: () => void;
    onPointerLeave: (e: PointerEvent) => void;
  };
}

/**
 * One tab stop for a chart's marks: arrows move, Home and End jump, Escape lets go, and Enter or
 * Space picks. A mouse points; a tap points and stays until focus leaves. Only what the keys reach
 * is announced, so a passing mouse stays quiet.
 */
export function usePlot(count: number, onPick?: (index: number) => void): Plot {
  const [at, setAt] = useState<{ index: number; keys: boolean } | null>(null);
  const active = at && at.index < count ? at.index : null;
  const point = (index: number) => {
    if (active !== index || at?.keys) setAt({ index, keys: false });
  };
  const clear = () => setAt(null);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || !count) return;
    let next: number;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = active === null ? 0 : Math.min(count - 1, active + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = active === null ? count - 1 : Math.max(0, active - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = count - 1;
    else {
      if (e.key === "Escape") clear();
      else if ((e.key === "Enter" || e.key === " ") && onPick && active !== null) {
        e.preventDefault();
        onPick(active);
      }
      return;
    }
    e.preventDefault();
    setAt({ index: next, keys: true });
  };
  return {
    active,
    announced: at?.keys ? active : null,
    point,
    props: {
      role: "group",
      tabIndex: 0,
      onKeyDown,
      onBlur: clear,
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType !== "touch") clear();
      },
    },
  };
}
