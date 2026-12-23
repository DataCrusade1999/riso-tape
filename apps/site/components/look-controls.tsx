"use client";
import { SegmentedControl } from "@datacrusade1999/riso-tape/react";
import { type SiteTheme, THEMES } from "../lib/themes";
import { showLook, useLook } from "../lib/use-look";

/** Themes the page you are on: for the docs and the editor, which have no theme of their own (board W9, #386). */
export function ThemeControl() {
  const { theme, dark } = useLook();
  return (
    <SegmentedControl
      label="Theme"
      value={theme}
      onValueChange={(next) => showLook({ theme: next as SiteTheme, dark }, "theme")}
      options={THEMES.map(({ theme: value, label }) => ({ value, label }))}
    />
  );
}

/** Dark, off at the start and remembered (board W8, #382). On a phone only the moon shows. */
export function DarkButton({ start }: { start?: SiteTheme }) {
  const { theme, dark } = useLook(start);
  return (
    <button type="button" className="site-icon" aria-pressed={dark} aria-label="Dark" onClick={() => showLook({ theme, dark: !dark }, "dark")}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
      <span className="site-icon__word">Dark</span>
    </button>
  );
}
