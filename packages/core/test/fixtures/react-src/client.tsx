"use client";
import { useState, type JSX } from "react";

export function Toggle(): JSX.Element {
  const [on, setOn] = useState(false);
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn(!on)}>
      {on ? "On" : "Off"}
    </button>
  );
}
