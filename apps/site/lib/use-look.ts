import { useCallback, useSyncExternalStore } from "react";
import { DARK_KEY, type Look, type SiteTheme, THEME_KEY, wear } from "./themes";

// The page's own attributes are the state, so every control on the page agrees with what is shown.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const NAMES = ["overprint", "bands", "gazette", "overprint dark", "bands dark", "gazette dark"] as const;
type Name = (typeof NAMES)[number];
function shown(): Name {
  const { theme, scheme } = document.documentElement.dataset;
  if (theme === "bands" || theme === "gazette") return scheme === "dark" ? `${theme} dark` : theme;
  return theme === "dark" ? "overprint dark" : "overprint";
}

/** Shows a look. Of what the reader chose, one half is remembered for the next page: a theme page's own theme never is. */
export function showLook(look: Look, remember?: "theme" | "dark") {
  wear(look);
  for (const listener of listeners) listener();
  try {
    if (remember === "theme") localStorage.setItem(THEME_KEY, look.theme);
    if (remember === "dark") localStorage.setItem(DARK_KEY, look.dark ? "1" : "0");
  } catch {
    // A browser that stores nothing still changes the page.
  }
}

/** The look the page has now. `start` is the theme the server sent, for the first render. */
export function useLook(start: SiteTheme = "overprint"): Look {
  const name = useSyncExternalStore(subscribe, shown, useCallback((): Name => start, [start]));
  return { theme: name.split(" ")[0] as SiteTheme, dark: name.endsWith("dark") };
}
