import { Link } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX } from "react";
import preview from "../.storybook/preview";

const stack: CSSProperties = { display: "grid", gap: "var(--rt-space-16)", justifyItems: "start", font: "18px/1.5 var(--rt-font-family-text)" };

function LinkStates(): JSX.Element {
  return (
    <div style={stack}>
      <Link href="#blog" data-testid="standalone">Read the blog</Link>
      <Link href="https://example.com" external target="_blank" data-testid="external">
        Example site
      </Link>
      <nav aria-label="Example navigation" style={{ display: "flex", gap: "var(--rt-component-nav-header-link-gap)" }}>
        <Link href="#projects" nav aria-current="page" data-testid="current">Projects</Link>
        <Link href="#blog" nav>Blog</Link>
        <Link href="#tools" nav>Tools</Link>
      </nav>
      <p style={{ margin: 0, maxInlineSize: "68ch" }}>
        Inside prose a link keeps the line height: see the <Link href="#notes" inline data-testid="inline">notes</Link> for details, or{" "}
        <Link href="https://example.com" external inline target="_blank" data-testid="inline-external">an example site</Link>.
      </p>
    </div>
  );
}

const meta = preview.meta({ title: "Components/Link", component: Link, parameters: { layout: "padded" } });

export const States = meta.story({ render: () => <LinkStates /> });
