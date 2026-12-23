import { useCallback, useSyncExternalStore } from "react";
import { DARK_KEY, FREE, type Look, OWN, type SiteTheme, THEME_KEY, wear } from "./themes";

// The page's own attributes are the state, so every control on the page agrees with what is shown.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  if (!listeners.size) {
    chosen = stored();
    addEventListener("pageshow", catchUp);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) removeEventListener("pageshow", catchUp);
  };
};
const NAMES = ["overprint", "bands", "gazette", "overprint dark", "bands dark", "gazette dark"] as const;
type Name = (typeof NAMES)[number];
function shown(): Name {
  const { theme, scheme } = document.documentElement.dataset;
  if (theme === "bands" || theme === "gazette") return scheme === "dark" ? `${theme} dark` : theme;
  return theme === "dark" ? "overprint dark" : "overprint";
}
const lookOf = (name: Name): Look => ({ theme: name.split(" ")[0] as SiteTheme, dark: name.endsWith("dark") });

function stored(): [theme: string | null, dark: string | null] {
  try {
    return [localStorage.getItem(THEME_KEY), localStorage.getItem(DARK_KEY)];
  } catch {
    return [null, null];
  }
}
/** What was stored when this page last looked. */
let chosen: ReturnType<typeof stored> = [null, null];

/** Back can bring a page as it was left, without running its script. It takes what the reader chose since, and nothing else. */
function catchUp({ persisted }: PageTransitionEvent) {
  if (!persisted) return;
  const [theme, dark] = stored();
  const now = lookOf(shown());
  const look: Look = {
    theme: theme !== chosen[0] && new RegExp(FREE).test(location.pathname) ? (theme as SiteTheme) : now.theme,
    dark: dark === chosen[1] ? now.dark : dark === "1",
  };
  // Back to a theme's own page is going to it.
  showLook(look, new RegExp(OWN).test(location.pathname) ? "theme" : undefined);
}

/** Shows a look. Of what the reader chose, one half is remembered for the next page. */
export function showLook(look: Look, remember?: "theme" | "dark") {
  wear(look);
  for (const listener of listeners) listener();
  try {
    if (remember === "theme") localStorage.setItem(THEME_KEY, look.theme);
    if (remember === "dark") localStorage.setItem(DARK_KEY, look.dark ? "1" : "0");
  } catch {
    // A browser that stores nothing still changes the page.
  }
  chosen = stored();
}

/** The look the page has now. `start` is the theme the server sent, for the first render. */
export function useLook(start: SiteTheme = "overprint"): Look {
  const name = useSyncExternalStore(subscribe, shown, useCallback((): Name => start, [start]));
  return lookOf(name);
}
