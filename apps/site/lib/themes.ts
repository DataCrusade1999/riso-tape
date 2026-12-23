export type SiteTheme = "overprint" | "bands" | "gazette";

/** The themes and their pages, in the order the header shows them. */
export const THEMES: { theme: SiteTheme; label: string; href: string }[] = [
  { theme: "overprint", label: "Overprint", href: "/" },
  { theme: "bands", label: "Bands", href: "/bands/" },
  { theme: "gazette", label: "Gazette", href: "/gazette/" },
];

/** A theme, light or dark: what the header's two controls set. */
export interface Look {
  theme: SiteTheme;
  dark: boolean;
}

// Each theme's page ground (DESIGN.md 13.2, 14.2). Overprint is the default theme on the default paper, so it sets neither.
export const GROUND = { overprint: undefined, bands: "aurora", gazette: "gazette" } as const;

/** The attributes a look needs. */
export const attributes = ({ theme, dark }: Look): { theme?: string; scheme?: string } =>
  theme === "overprint" ? (dark ? { theme: "dark" } : {}) : { theme, ...(dark ? { scheme: "dark" } : {}) };

/** Puts a look on the page. */
export function wear(look: Look) {
  const set = (data: DOMStringMap, name: string, value?: string) => {
    if (value) data[name] = value;
    else delete data[name];
  };
  const { theme, scheme } = attributes(look);
  set(document.documentElement.dataset, "theme", theme);
  set(document.documentElement.dataset, "scheme", scheme);
  set(document.body.dataset, "rtGround", GROUND[look.theme]);
}

export const THEME_KEY = "site-theme";
export const DARK_KEY = "site-dark";
/** The pages that have no theme of their own. The header's Theme control themes them, and their address says nothing of it. */
export const FREE = "^/(docs|play)/";

/**
 * `wear` for the look the reader chose last, as text: it runs in the page before anything is painted, so a
 * dark page never flashes light. It starts from the light page of the theme that the server sent.
 */
export const WEAR_FIRST = `try{let h=document.documentElement.dataset,b=document.body.dataset,t=localStorage.getItem("${THEME_KEY}");
if(new RegExp("${FREE}").test(location.pathname)&&(t==="bands"||t==="gazette")){h.theme=t;b.rtGround=t==="bands"?"${GROUND.bands}":"${GROUND.gazette}"}
if(localStorage.getItem("${DARK_KEY}")==="1")h.theme?h.scheme="dark":h.theme="dark"}catch{}`;
