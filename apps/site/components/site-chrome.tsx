import type { ReactNode } from "react";
import { Cassette, CodeBlock, Footer, Link, Page, SkipLink } from "@datacrusade1999/riso-tape/react";
import type { SiteTheme } from "../lib/theme-layout";
import { GettingStarted } from "./getting-started";
import "./site-chrome.css";

const REPO = "https://github.com/DataCrusade1999/riso-tape";
const DOCS = `${REPO}#use-it-today`;
const NPM = "https://www.npmjs.com/package/@datacrusade1999/riso-tape";

const TABS: { theme: SiteTheme; label: string; href: string }[] = [
  { theme: "overprint", label: "Overprint", href: "/" },
  { theme: "bands", label: "Bands", href: "/bands/" },
  { theme: "gazette", label: "Gazette", href: "/gazette/" },
];

function Header({ theme }: { theme: SiteTheme }) {
  return (
    <header className="rt-site-header site-header">
      <div className="rt-site-header__box">
        <a className="rt-site-header__wordmark" href="/">
          riso-tape
        </a>
        <nav className="site-themes" aria-labelledby="site-themes-label">
          <span className="site-themes__label" id="site-themes-label">
            Theme
          </span>
          <ul className="site-seg">
            {TABS.map((tab) => {
              const current = tab.theme === theme;
              return (
                <li key={tab.theme}>
                  <a className="site-seg__tab" href={tab.href} aria-current={current ? "page" : undefined}>
                    {current ? (
                      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                        <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" />
                      </svg>
                    ) : null}
                    {tab.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <nav className="site-links" aria-label="Primary">
          <ul>
            <li>
              <Link nav href={DOCS} external>Docs</Link>
            </li>
            <li>
              <Link nav href="/storybook/">Storybook</Link>
            </li>
            <li>
              <Link nav href={REPO} external>GitHub</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

/** The frame every showcase page shares: skip link, header, hero, the page's screen, getting started and footer. */
export function SiteChrome({ theme, children }: { theme: SiteTheme; children?: ReactNode }) {
  return (
    <>
      <SkipLink targetId="main" />
      <Header theme={theme} />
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
