import type { ReactNode } from "react";
import { Button, CallToAction, Cassette, CodeBlock, Link, Panel, Title, UnitGrid } from "@datacrusade1999/riso-tape/react";
import type { SiteTheme } from "../lib/themes";
import { parties, SEATS } from "../screens/made-up-results";
import "./hero.css";

const LEAD: Record<SiteTheme, string> = {
  overprint: "React components that print like a risograph: two inks, real dots, hard shadows. This is Overprint, for reading and calm dashboards.",
  bands: "React components at full volume: five inks, stacked shadows, stickers. This is Bands, for launches and first runs.",
  gazette: "React components for dense public data: tables, maps and shares in eight checked inks. This is Gazette, for results and records.",
};

const BANDS = ["teal", "gold", "coral", "magenta", "nile"];

/** What each theme prints best (board W8). The first two are flat drawings behind the kit's cassette; the third is a chart. */
const PICTURE: Record<SiteTheme, ReactNode> = {
  overprint: (
    <div className="site-print">
      <img src="/hero-print.svg" alt="" width={620} height={520} fetchPriority="high" />
      <Cassette name="riso-tape" className="site-print__cassette" />
    </div>
  ),
  bands: (
    <div className="site-print site-print--bands">
      <svg viewBox="0 0 620 460" aria-hidden="true">
        {BANDS.map((band, i) => (
          <path key={band} d={`M${112 + i * 46} 460L${322 + i * 46} 0h46L${158 + i * 46} 460z`} fill={`var(--rt-band-${band})`} />
        ))}
      </svg>
      <Cassette name="riso-tape" className="site-print__cassette" />
    </div>
  ),
  gazette: (
    <Panel>
      <UnitGrid
        title={`Riverland Assembly, ${SEATS} seats`}
        unit="seats"
        note="A made-up place with made-up parties."
        groups={parties.map(({ name, slot, won, leading }) => ({ label: name, slot, value: won + leading }))}
        marker={{ value: SEATS / 2 + 1, label: "Majority" }}
      />
    </Panel>
  ),
};

/** The first screen of a theme's page: its name, what it is for, one main step and its picture (#383). */
export function Hero({ theme }: { theme: SiteTheme }) {
  const start = <a href="#get-started">Get started</a>;
  return (
    <section className="site-hero" aria-labelledby="site-hero-title">
      {theme === "gazette" && <span className="site-hero__ground" data-rt-ground="split-fountain" />}
      <div className="site-hero__text">
        <Title id="site-hero-title" className="site-hero__title" size="name">
          riso-tape
        </Title>
        <p className="site-hero__lead">{LEAD[theme]}</p>
        <div className="site-hero__links">
          {theme === "bands" ? (
            <CallToAction asChild sticker="Free">
              {start}
            </CallToAction>
          ) : (
            <Button variant="primary" asChild>
              {start}
            </Button>
          )}
          <Link href="/docs/">Read the docs</Link>
          <Link href="/play/">Try the editor</Link>
        </div>
        <CodeBlock code="npm install @datacrusade1999/riso-tape" wrap />
      </div>
      {PICTURE[theme]}
    </section>
  );
}
