"use client";
import type { ComponentProps } from "react";
import { Footer, Menu, MenuChoice, MenuLinks, SiteHeader, Switch } from "@datacrusade1999/riso-tape/react";
import { GROUND, hrefIn, type SiteTheme, THEMES } from "../lib/themes";
import { showLook, useLook } from "../lib/use-look";

/** The package's header, standing on the ground that the page has now (board B34). Its links keep the look. */
export function LookHeader({ start, wordmarkHref, items, ...rest }: { start?: SiteTheme } & Omit<ComponentProps<typeof SiteHeader>, "ground">) {
  const look = useLook(start);
  return <SiteHeader ground={GROUND[look.theme]} wordmarkHref={hrefIn(look, wordmarkHref)} items={items.map((item) => ({ ...item, href: hrefIn(look, item.href) }))} {...rest} />;
}

/** The package's footer, whose links keep the look. */
export function LookFooter({ start, links, ...rest }: { start?: SiteTheme } & ComponentProps<typeof Footer>) {
  const look = useLook(start);
  return <Footer links={links?.map((link) => ({ ...link, href: hrefIn(look, link.href) }))} {...rest} />;
}

const Moon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
  </svg>
);

/** Three of a theme's inks, so the menu shows what it says. */
const Inks = ({ theme }: { theme: SiteTheme }) => (
  <span className="site-inks" data-inks={theme} aria-hidden="true">
    <span />
    <span />
    <span />
  </span>
);

/**
 * The look of the page (board B34, #422): one button that names the theme and opens the three of them, and a moon
 * for dark at its end. On a theme's page (`page`) the menu is links to the others. The docs and the editor have no
 * theme of their own, so there it themes the page you are on (#386). On a phone the moon is a switch in the menu.
 * The package's Menu, so the links work without scripts.
 */
export function LookControls({ page }: { page?: SiteTheme }) {
  const { theme, dark } = useLook(page);
  const setDark = (next: boolean) => showLook({ theme, dark: next }, "dark");

  return (
    <div className="site-look" data-page={page}>
      <Menu
        className="site-look__themes"
        label={
          <>
            {/* All three, and the page's CSS shows the one it wears: the server can't know it, and waiting for React would flash. */}
            <span className="rt-visually-hidden">Theme: </span>
            {THEMES.map(({ theme: name, label }) => (
              <span key={name} className="site-look__now" data-inks={name}>
                <Inks theme={name} />
                <span className="site-icon__word">{label}</span>
              </span>
            ))}
          </>
        }
      >
        {page ? (
          <MenuLinks label="Theme" items={THEMES.map(({ theme: name, label, href }) => ({ label, href, current: name === page, icon: <Inks theme={name} /> }))} />
        ) : (
          <MenuChoice
            label="Theme"
            name="site-theme"
            value={theme}
            onValueChange={(name) => showLook({ theme: name as SiteTheme, dark }, "theme")}
            options={THEMES.map(({ theme: name, label }) => ({ value: name, label, icon: <Inks theme={name} /> }))}
          />
        )}
        <Switch
          className="site-look__switch"
          label={
            <span className="site-look__word">
              <Moon />
              Dark
            </span>
          }
          checked={dark}
          onCheckedChange={setDark}
        />
      </Menu>
      <button type="button" className="site-icon site-look__dark" aria-pressed={dark} aria-label="Dark" onClick={() => setDark(!dark)}>
        <Moon />
      </button>
    </div>
  );
}
