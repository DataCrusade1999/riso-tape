import type { ReactNode } from "react";
import { GROUND, type SiteTheme } from "./themes";
import "./styles";
import { Visits } from "./visits";

export type { SiteTheme };

export function ThemeLayout({ theme, children }: { theme: SiteTheme; children: ReactNode }) {
  return (
    <html lang="en" data-theme={theme === "overprint" ? undefined : theme}>
      <body data-rt-ground={GROUND[theme]}>
        {children}
        {process.env.VERCEL && <Visits />}
      </body>
    </html>
  );
}
