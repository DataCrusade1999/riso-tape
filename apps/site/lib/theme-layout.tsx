import { Analytics } from "@vercel/analytics/next";
import type { ReactNode } from "react";
// The stylesheets are imported here once, in a consumer's order: fonts, tokens, page, grounds, components.
import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";
import "@datacrusade1999/riso-tape/css/fonts/sixtyfour.css";
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/css/page.css";
import "@datacrusade1999/riso-tape/css/grounds.css";
import "@datacrusade1999/riso-tape/react/styles.css";

export type SiteTheme = "overprint" | "bands" | "gazette";

// Each theme's page ground (DESIGN.md 13.2, 14.2). Overprint is the default theme on the default paper, so it sets neither.
const GROUND = { overprint: undefined, bands: "aurora", gazette: "gazette" } as const;

export function ThemeLayout({ theme, children }: { theme: SiteTheme; children: ReactNode }) {
  return (
    <html lang="en" data-theme={theme === "overprint" ? undefined : theme}>
      <body data-rt-ground={GROUND[theme]}>
        {children}
        {/* Counts visits, without cookies. Its script exists only on Vercel. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
