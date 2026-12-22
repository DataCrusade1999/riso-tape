import type { ReactNode } from "react";
// The stylesheets are imported here once, in a consumer's order: fonts, tokens, grounds, components.
import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";
import "@datacrusade1999/riso-tape/css/fonts/sixtyfour.css";
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/css/grounds.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import "./page.css";

export type SiteTheme = "overprint" | "bands" | "gazette";

// Overprint is the default theme, so it carries no data-theme attribute.
export function ThemeLayout({ theme, children }: { theme: SiteTheme; children: ReactNode }) {
  return (
    <html lang="en" data-theme={theme === "overprint" ? undefined : theme}>
      <body>{children}</body>
    </html>
  );
}
