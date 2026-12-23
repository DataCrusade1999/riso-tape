export type SiteTheme = "overprint" | "bands" | "gazette";

// Each theme's page ground (DESIGN.md 13.2, 14.2). Overprint is the default theme on the default paper, so it sets neither.
export const GROUND = { overprint: undefined, bands: "aurora", gazette: "gazette" } as const;
