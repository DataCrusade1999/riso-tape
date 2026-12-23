import type { ReactNode } from "react";
import { Disclosure, Link, Page } from "@datacrusade1999/riso-tape/react";
import { SiteFrame } from "../components/site-chrome";
import type { Section } from "./guides";
import { OnThisPage, ShowCurrent } from "./on-this-page";
import { GROUPS, PAGES } from "./pages";
import "./docs.css";

function Menu({ href }: { href: string }) {
  return GROUPS.map((group) => (
    <section key={group.name}>
      <h2>{group.name}</h2>
      <ul>
        {group.pages.map((page) => (
          <li key={page.href}>
            <Link nav href={page.href} aria-current={page.href === href ? "page" : undefined}>
              {page.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ));
}

/** A docs page (boards W4 and W9): the menu beside it, or above it in a disclosure on a small screen, and the list of its sections if it has any. */
export function DocsPage({ href, sections = [], children }: { href: string; sections?: Section[]; children: ReactNode }) {
  const at = PAGES.findIndex((p) => p.href === href);
  const page = PAGES[at];
  const [before, after] = [PAGES[at - 1], PAGES[at + 1]];
  return (
    <SiteFrame current="docs">
      <Page>
        <div className="docs">
          <nav className="docs-menu" aria-label="Docs">
            <Disclosure className="docs-menu__small" summary="All docs">
              <Menu href={href} />
            </Disclosure>
            <div className="docs-menu__wide">
              <Menu href={href} />
            </div>
            <ShowCurrent />
          </nav>
          {sections.length > 1 && <OnThisPage sections={sections} />}
          <main id="main" className="docs-main">
            <div>
              <h1>{page.name}</h1>
              <p className="docs-lead">{page.lead}</p>
            </div>
            {children}
            <nav className="docs-next" aria-label="Next and previous">
              {before && (
                <span>
                  Before: <Link href={before.href}>{before.name}</Link>
                </span>
              )}
              {after && (
                <span className="docs-next__after">
                  Next: <Link href={after.href}>{after.name}</Link>
                </span>
              )}
            </nav>
          </main>
        </div>
      </Page>
    </SiteFrame>
  );
}
