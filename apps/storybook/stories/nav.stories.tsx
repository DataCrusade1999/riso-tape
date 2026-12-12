import { BottomBar, Button, Footer, type NavItem, Page, Section, SiteHeader, SkipLink } from "@datacrusade1999/riso-tape/react";
import type { JSX } from "react";
import preview from "../.storybook/preview";

const glyph = (d: string) => (
  <svg viewBox="0 0 24 24" focusable="false">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

const ITEMS: [NavItem, NavItem, NavItem, NavItem] = [
  { label: "Home", href: "#home", current: true, icon: glyph("M3 11 12 3l9 8v10H3z") },
  { label: "Tools", href: "#tools", icon: glyph("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z") },
  { label: "Writing", href: "#writing", icon: glyph("M4 20h16M6 16 16 6l2 2L8 18H6z") },
  { label: "About", href: "#about", icon: glyph("M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c1-5 15-5 16 0") },
];

function Site(): JSX.Element {
  return (
    <>
      <SkipLink targetId="main" />
      <SiteHeader wordmark="Your Name" wordmarkHref="#home" items={ITEMS} search={<Button variant="ghost">Search</Button>} />
      <Page as="main" id="main" bottomBar>
        <Section aria-labelledby="h">
          <h1 id="h">Page content</h1>
          <p>From 900px the header carries the primary navigation; below it the bottom bar does. Tab once to see the skip link.</p>
        </Section>
      </Page>
      <Footer
        wordmark="Your Name"
        links={[
          { label: "Writing", href: "#writing" },
          { label: "Source", href: "https://example.com", external: true },
          { label: "Contact", href: "#contact" },
        ]}
        note="MIT licence"
      />
      <BottomBar items={ITEMS} search={{ onOpen: () => {} }} />
    </>
  );
}

const meta = preview.meta({ title: "Components/Navigation", parameters: { layout: "fullscreen" } });

/** A whole page frame: SkipLink, SiteHeader, Page, Footer and BottomBar. Resize below 900px for the bottom bar. */
export const SiteFrame = meta.story({ name: "Site", render: () => <Site /> });
/** The same under Bands. */
export const Bands = meta.story({ globals: { theme: "bands" }, render: () => <Site /> });
