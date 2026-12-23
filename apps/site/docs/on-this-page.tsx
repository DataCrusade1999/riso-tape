"use client";
import { Disclosure, Link } from "@datacrusade1999/riso-tape/react";
import { useEffect, useState } from "react";
import type { Section } from "./guides";

/** The sections of a long page, and which one you are in (board W9, #384): beside the page, or above it in a disclosure on a small screen. */
export function OnThisPage({ sections }: { sections: Section[] }) {
  const [at, setAt] = useState<string>();
  useEffect(() => {
    const top = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
    const current = () => {
      // At the end of the page the last sections can't come any higher: it is the one that was asked for, or the last.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        const asked = sections.find(({ id }) => `#${id}` === window.location.hash && top(id) >= 0);
        if (asked) return asked.id;
        if (window.scrollY > 0) return sections.at(-1)?.id;
      }
      return sections.findLast(({ id }) => top(id) < window.innerHeight / 3)?.id ?? sections[0]?.id;
    };
    const update = () => setAt(current());
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("hashchange", update);
    };
  }, [sections]);
  const list = (
    <ul>
      {sections.map(({ id, title }) => (
        <li key={id}>
          <Link nav href={`#${id}`} aria-current={id === at ? "true" : undefined}>
            {title}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <nav className="docs-toc" aria-label="On this page">
      <Disclosure className="docs-toc__small" summary="On this page">
        {list}
      </Disclosure>
      <div className="docs-toc__wide">
        <h2>On this page</h2>
        {list}
      </div>
    </nav>
  );
}

/** Scrolls the menu, which has more pages than a screen holds, to the page you are on. */
export function ShowCurrent() {
  useEffect(() => {
    const menu = document.querySelector<HTMLElement>(".docs-menu__wide");
    const link = menu?.querySelector<HTMLElement>("[aria-current]");
    if (menu && link && link.offsetTop > menu.clientHeight - 100) menu.scrollTop = link.offsetTop - menu.clientHeight / 2;
  }, []);
  return null;
}
