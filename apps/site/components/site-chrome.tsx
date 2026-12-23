import type { ReactNode } from "react";
import { Cassette, CodeBlock, Footer, Link, Page, SegmentedNav, SiteHeader, SkipLink, Title } from "@datacrusade1999/riso-tape/react";
import type { SiteTheme } from "../lib/theme-layout";
import { version } from "../lib/release";
import { GettingStarted } from "./getting-started";
import "./site-chrome.css";

const REPO = "https://github.com/DataCrusade1999/riso-tape";
const DOCS = "/docs/";
const EDITOR = "/play/";
const NPM = "https://www.npmjs.com/package/@datacrusade1999/riso-tape";

const THEMES: { theme: SiteTheme; label: string; href: string }[] = [
  { theme: "overprint", label: "Overprint", href: "/" },
  { theme: "bands", label: "Bands", href: "/bands/" },
  { theme: "gazette", label: "Gazette", href: "/gazette/" },
];

/** What every page of the site shares: skip link, header and footer. The page brings its own `<main id="main">`. */
export function SiteFrame({ theme, current, children }: { theme?: SiteTheme; current?: "docs" | "editor"; children: ReactNode }) {
  return (
    <>
      <SkipLink targetId="main" />
      <SiteHeader
        wordmark="riso-tape"
        wordmarkHref="/"
        secondaryNav={<SegmentedNav label="Theme" items={THEMES.map(({ theme: name, label, href }) => ({ label, href, current: name === theme }))} />}
        items={[
          { label: "Docs", href: DOCS, current: current === "docs" },
          { label: "Editor", href: EDITOR, current: current === "editor" },
          { label: "Storybook", href: "/storybook/" },
          { label: "GitHub", href: REPO, external: true },
        ]}
        phoneLinks="stacked"
      />
      {children}
      <Footer
        wordmark="riso-tape"
        links={[
          { label: "Docs", href: DOCS },
          { label: "Editor", href: EDITOR },
          { label: "Storybook", href: "/storybook/" },
          { label: "Playground", href: "/playground/" },
          { label: "GitHub", href: REPO, external: true },
          { label: "npm", href: NPM, external: true },
        ]}
        note={`${version ? `Version ${version}. ` : ""}MIT licence. Every page here is built with riso-tape.`}
      />
    </>
  );
}

/** A showcase page: the hero, the page's screen and getting started. */
export function SiteChrome({ theme, children }: { theme: SiteTheme; children?: ReactNode }) {
  return (
    <SiteFrame theme={theme}>
      <Page as="main" id="main">
        <section className="site-hero" aria-labelledby="site-hero-title">
          <div className="site-hero__text">
            <Title id="site-hero-title" className="site-hero__title" size="name">
              riso-tape
            </Title>
            <p className="site-hero__lead">A design system that prints like a risograph: React components, tokens and grounds in three themes. This site is built from nothing else.</p>
            <CodeBlock code="npm install @datacrusade1999/riso-tape" />
            <div className="site-hero__links">
              <Link href={DOCS}>Read the docs</Link>
              <Link href={EDITOR}>Try it in the editor</Link>
              <Link href="/storybook/">Open Storybook</Link>
              <Link href={REPO} external>See the source on GitHub</Link>
            </div>
          </div>
          <Cassette name="riso-tape" className="site-hero__cassette" />
        </section>
        {children}
        <GettingStarted theme={theme} />
      </Page>
    </SiteFrame>
  );
}
