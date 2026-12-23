import { Link } from "@datacrusade1999/riso-tape/react";
import { DocsPage } from "../../../docs/docs-page";
import { GROUPS } from "../../../docs/pages";
import { pageMeta } from "../../../lib/page-meta";

export const metadata = pageMeta({ path: "/docs/", title: "Docs · riso-tape", description: "How to install and use riso-tape: foundations, components and 3D." });

export default function DocsOverview() {
  return (
    <DocsPage href="/docs/">
      <p>
        riso-tape is a design system that looks printed: hard shadows, dots instead of blur, two inks a hair out of register. You get React components, the tokens behind them, and three themes that change the look without changing your code. New here? <Link inline href="/docs/start/">Get started</Link>.
      </p>
      {GROUPS.map((group) => (
        <section key={group.name} aria-labelledby={`group-${group.name}`}>
          <h2 id={`group-${group.name}`}>{group.name}</h2>
          <ul className="docs-rows docs-index">
            {group.pages
              .filter((page) => page.href !== "/docs/")
              .map((page) => (
                <li key={page.href}>
                  <Link href={page.href}>{page.name}</Link>
                  <span>{page.lead}</span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </DocsPage>
  );
}
