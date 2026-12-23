import type { ReactNode } from "react";
import { Page, SkipLink } from "@datacrusade1999/riso-tape/react";
import { version } from "../lib/release";
import type { SiteTheme } from "../lib/themes";
import { GettingStarted } from "./getting-started";
import { Hero } from "./hero";
import { LookControls, LookFooter, LookHeader } from "./look-controls";
import { OtherLooks } from "./other-looks";
import { Search } from "./search";
import "./site-chrome.css";

const REPO = "https://github.com/DataCrusade1999/riso-tape";
const DOCS = "/docs/";
const EDITOR = "/play/";
const NPM = "https://www.npmjs.com/package/@datacrusade1999/riso-tape";

/**
 * What every page of the site shares: skip link, header and footer. The page brings its own `<main id="main">`.
 * On a theme's page the theme menu is links to the other themes' pages. Elsewhere it themes the page you are on.
 */
export function SiteFrame({ theme, current, children }: { theme?: SiteTheme; current?: "docs" | "editor"; children: ReactNode }) {
  return (
    <div className={theme === "gazette" ? "site--fountain" : undefined}>
      <SkipLink targetId="main" />
      <LookHeader
        start={theme}
        className="site-header"
        sticky
        wordmark="riso-tape"
        wordmarkHref="/"
        wordmarkFrame="shadow"
        linksAlign="center"
        items={[
          { label: "Docs", href: DOCS, current: current === "docs" },
          { label: "Editor", href: EDITOR, current: current === "editor" },
          { label: "Storybook", href: "/storybook/", hideOnPhone: true },
          { label: "GitHub", href: REPO, external: true, hideOnPhone: true },
        ]}
        phoneLinks="inline"
        search={
          <>
            <LookControls page={theme} />
            <Search />
          </>
        }
      />
      {/* The page's ground, before the first paint. React sets the same one when it starts. */}
      <script dangerouslySetInnerHTML={{ __html: 'if(document.body.dataset.rtGround)document.querySelector(".site-header").dataset.rtGround=document.body.dataset.rtGround' }} />
      {children}
      <LookFooter
        start={theme}
        wordmark="riso-tape"
        links={[
          { label: "Docs", href: DOCS },
          { label: "Editor", href: EDITOR },
          { label: "Storybook", href: "/storybook/" },
          { label: "3D showcase", href: "/showcase/" },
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
