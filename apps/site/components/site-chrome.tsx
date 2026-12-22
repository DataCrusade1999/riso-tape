import type { ReactNode } from "react";
import { Cassette, CodeBlock, Footer, Link, Page, SegmentedNav, SiteHeader, SkipLink } from "@datacrusade1999/riso-tape/react";
import type { SiteTheme } from "../lib/theme-layout";
import { GettingStarted } from "./getting-started";
import "./site-chrome.css";

const REPO = "https://github.com/DataCrusade1999/riso-tape";
const DOCS = `${REPO}#use-it-today`;
const NPM = "https://www.npmjs.com/package/@datacrusade1999/riso-tape";

const THEMES: { theme: SiteTheme; label: string; href: string }[] = [
  { theme: "overprint", label: "Overprint", href: "/" },
  { theme: "bands", label: "Bands", href: "/bands/" },
  { theme: "gazette", label: "Gazette", href: "/gazette/" },
];

/** The frame every showcase page shares: skip link, header, hero, the page's screen, getting started and footer. */
export function SiteChrome({ theme, children }: { theme: SiteTheme; children?: ReactNode }) {
  return (
    <>
      <SkipLink targetId="main" />
      <SiteHeader
        wordmark="riso-tape"
        wordmarkHref="/"
        secondaryNav={<SegmentedNav label="Theme" items={THEMES.map(({ theme: name, label, href }) => ({ label, href, current: name === theme }))} />}
        items={[
          { label: "Docs", href: DOCS, external: true },
          { label: "Storybook", href: "/storybook/" },
          { label: "GitHub", href: REPO, external: true },
        ]}
        phoneLinks="stacked"
      />
      <Page as="main" id="main">
        <section className="site-hero" aria-labelledby="site-hero-title">
          <div className="site-hero__text">
            <h1 id="site-hero-title" className="site-hero__title">
              <span className="site-hero__ghost" aria-hidden="true">
                riso-tape
              </span>
              <span>riso-tape</span>
            </h1>
            <p className="site-hero__lead">A design system that prints like a risograph: React components, tokens and grounds in three themes. This site is built from nothing else.</p>
            <CodeBlock code="npm install @datacrusade1999/riso-tape" />
            <div className="site-hero__links">
              <Link href={DOCS}>Read the docs</Link>
              <Link href="/storybook/">Open Storybook</Link>
              <Link href={REPO} external>See the source on GitHub</Link>
            </div>
          </div>
          <Cassette name="riso-tape" className="site-hero__cassette" />
        </section>
        {children}
        <GettingStarted theme={theme} />
      </Page>
      <Footer
        wordmark="riso-tape"
        links={[
          { label: "Docs", href: DOCS, external: true },
          { label: "Storybook", href: "/storybook/" },
          { label: "Playground", href: "/playground/" },
          { label: "GitHub", href: REPO, external: true },
          { label: "npm", href: NPM, external: true },
        ]}
        note="MIT licence. Every page here is built with riso-tape."
      />
    </>
  );
}
