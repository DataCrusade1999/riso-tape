import type { ReactNode } from "react";
import { GROUND, type SiteTheme, WEAR_FIRST } from "./themes";
import "./styles";
import { Visits } from "./visits";

export type { SiteTheme };

export function ThemeLayout({ theme, children }: { theme: SiteTheme; children: ReactNode }) {
  // The script changes these attributes before React starts, so React is told not to mind.
  return (
    <html lang="en" data-theme={theme === "overprint" ? undefined : theme} suppressHydrationWarning>
      <body data-rt-ground={GROUND[theme]} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: WEAR_FIRST }} />
        {children}
        {process.env.VERCEL && <Visits />}
      </body>
    </html>
  );
}
