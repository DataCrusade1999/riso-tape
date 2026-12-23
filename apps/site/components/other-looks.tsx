"use client";
import { Button, Link, Panel, StatusBadge } from "@datacrusade1999/riso-tape/react";
import { attributes, GROUND, type SiteTheme, THEMES } from "../lib/themes";
import { useLook } from "../lib/use-look";

/** A sample of the two themes this page isn't in, each leading to its page (board W8). They go dark with the page. */
export function OtherLooks({ theme: here }: { theme: SiteTheme }) {
  const { dark } = useLook(here);
  return (
    <section className="site-others" aria-labelledby="other-looks">
      <h2 id="other-looks">The same components, in the other two looks</h2>
      <div className="site-others__row">
        {THEMES.filter(({ theme }) => theme !== here).map(({ theme, label, href }) => {
          const look = attributes({ theme, dark });
          return (
            <div key={theme} className="site-others__sample" data-theme={look.theme ?? "light"} data-scheme={look.scheme} data-rt-ground={GROUND[theme]}>
              <Panel>
                <div className="site-others__line">
                  <h3>{label}</h3>
                  <StatusBadge status="live" />
                  <StatusBadge status="down" />
                </div>
                <div className="site-others__line">
                  <Button variant="primary">Save</Button>
                  <Button>Export</Button>
                </div>
                <Link href={href}>See {label}</Link>
              </Panel>
            </div>
          );
        })}
      </div>
    </section>
  );
}
