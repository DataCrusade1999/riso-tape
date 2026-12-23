import type { ReactNode } from "react";
import { Footer, Page, SegmentedNav, SiteHeader, SkipLink } from "@datacrusade1999/riso-tape/react";
import { version } from "../lib/release";
import { type SiteTheme, THEMES } from "../lib/themes";
import { GettingStarted } from "./getting-started";
import { Hero } from "./hero";
import { DarkButton, ThemeControl } from "./look-controls";
import { OtherLooks } from "./other-looks";
import { Search } from "./search";
import "./site-chrome.css";

const REPO = "https://github.com/DataCrusade1999/riso-tape";
const DOCS = "/docs/";
const EDITOR = "/play/";
const NPM = "https://www.npmjs.com/package/@datacrusade1999/riso-tape";

/**
 * What every page of the site shares: skip link, header and footer. The page brings its own `<main id="main">`.
 * On a theme's page the Theme control is links to the other themes' pages. Elsewhere it themes the page you are on.
 */
export function SiteFrame({ theme, current, children }: { theme?: SiteTheme; current?: "docs" | "editor"; children: ReactNode }) {
  return (
    <div className={theme === "gazette" ? "site--fountain" : undefined}>
      <SkipLink targetId="main" />
      <div className="site-top">
        <SiteHeader
          wordmark="riso-tape"
          wordmarkHref="/"
          secondaryNav={
            <>
              {theme ? <SegmentedNav label="Theme" items={THEMES.map(({ theme: name, label, href }) => ({ label, href, current: name === theme }))} /> : <ThemeControl />}
              <DarkButton start={theme} />
            </>
          }
          items={[
            { label: "Docs", href: DOCS, current: current === "docs" },
            { label: "Editor", href: EDITOR, current: current === "editor" },
            { label: "Storybook", href: "/storybook/", hideOnPhone: true },
            { label: "GitHub", href: REPO, external: true, hideOnPhone: true },
          ]}
          phoneLinks="inline"
          search={<Search />}
        />
      </div>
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
    </div>
  );
}

/** A showcase page: the hero, a sample of the other themes, the page's screen and getting started. */
export function SiteChrome({ theme, children }: { theme: SiteTheme; children?: ReactNode }) {
  return (
    <SiteFrame theme={theme}>
      <Page as="main" id="main">
        <Hero theme={theme} />
        <OtherLooks theme={theme} />
        {children}
        <GettingStarted theme={theme} />
      </Page>
    </SiteFrame>
  );
}
