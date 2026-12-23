"use client";
import { type ComponentProps, useEffect, useRef } from "react";
import { Footer, SiteHeader, Switch } from "@datacrusade1999/riso-tape/react";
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

const Line = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The look of the page (board B34, #422): one button that names the theme and opens the three of them, and a moon
 * for dark at its end. On a theme's page (`page`) the menu is links to the others. The docs and the editor have no
 * theme of their own, so there it themes the page you are on (#386). On a phone the moon is a switch in the menu.
 * A native disclosure, so the links work without scripts.
 */
export function LookControls({ page }: { page?: SiteTheme }) {
  const { theme, dark } = useLook(page);
  const menu = useRef<HTMLDetailsElement>(null);
  const setDark = (next: boolean) => showLook({ theme, dark: next }, "dark");

  useEffect(() => {
    const close = () => menu.current?.removeAttribute("open");
    // A press or the focus going anywhere else closes it.
    const elsewhere = ({ target }: Event) => {
      if (!menu.current?.contains(target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !menu.current?.open) return;
      const inside = menu.current.contains(document.activeElement);
      close();
      if (inside) menu.current.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", elsewhere);
    document.addEventListener("focusin", elsewhere);
    document.addEventListener("keydown", escape);
    // Back can bring the page as it was left, with the menu open.
    window.addEventListener("pagehide", close);
    return () => {
      document.removeEventListener("pointerdown", elsewhere);
      document.removeEventListener("focusin", elsewhere);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("pagehide", close);
    };
  }, []);

  return (
    <div className="site-look" data-page={page}>
      <details ref={menu} className="site-look__themes">
        <summary className="site-icon">
          {/* All three, and the page's CSS shows the one it wears: the server can't know it, and waiting for React would flash. */}
          <span className="rt-visually-hidden">Theme: </span>
          {THEMES.map(({ theme: name, label }) => (
            <span key={name} className="site-look__now" data-inks={name}>
              <Inks theme={name} />
              <span className="site-icon__word">{label}</span>
            </span>
          ))}
          <Line d="M6 9.5l6 6 6-6" />
        </summary>
        <div className="site-menu">
          {page ? (
            <nav aria-label="Theme">
              <ul>
                {THEMES.map(({ theme: name, label, href }) => (
                  <li key={name}>
                    <a className="site-menu__item" href={href} aria-current={name === page ? "page" : undefined}>
                      <Inks theme={name} />
                      {label}
                      {name === page && <Line d="M5 12.5l4.5 4.5L19 7.5" />}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <div role="radiogroup" aria-label="Theme">
              {THEMES.map(({ theme: name, label }) => (
                <label key={name} className="site-menu__item">
                  <input className="rt-visually-hidden" type="radio" name="site-theme" checked={name === theme} onChange={() => showLook({ theme: name, dark }, "theme")} />
                  <Inks theme={name} />
                  {label}
                  {name === theme && <Line d="M5 12.5l4.5 4.5L19 7.5" />}
                </label>
              ))}
            </div>
          )}
          <Switch
            className="site-menu__dark"
            label={
              <span className="site-menu__word">
                <Moon />
                Dark
              </span>
            }
            checked={dark}
            onCheckedChange={setDark}
          />
        </div>
      </details>
      <button type="button" className="site-icon site-look__dark" aria-pressed={dark} aria-label="Dark" onClick={() => setDark(!dark)}>
        <Moon />
      </button>
    </div>
  );
}
