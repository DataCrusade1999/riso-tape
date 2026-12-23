import type { ReactNode } from "react";
import type { SiteTheme } from "../lib/themes";
import { ScreenCode } from "./screen-code";

interface ScreenProps {
  theme: SiteTheme;
  title: string;
  lead: string;
  /** The screen's file name and its text, for "See the code". */
  file: string;
  source: string;
  children: ReactNode;
}

/** A theme's screen on its page: a heading, a line on what it shows, the screen, and its code. */
export function Screen({ theme, title, lead, file, source, children }: ScreenProps) {
  return (
    <section className="site-screen" aria-labelledby="screen">
      <div>
        <h2 id="screen">{title}</h2>
        <p className="site-sub">{lead}</p>
      </div>
      {children}
      <ScreenCode theme={theme} name={file} source={source} />
    </section>
  );
}
