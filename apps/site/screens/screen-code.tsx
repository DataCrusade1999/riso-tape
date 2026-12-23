import { CodeBlock, Disclosure } from "@datacrusade1999/riso-tape/react";
import { attributes, type SiteTheme } from "../lib/themes";

function tag(theme: SiteTheme, dark: boolean) {
  const look = attributes({ theme, dark });
  return `<html lang="en"${look.theme ? ` data-theme="${look.theme}"` : ""}${look.scheme ? ` data-scheme="${look.scheme}"` : ""}>`;
}

/** "See the code" under a screen: opens the screen's own source, with a copy button, and the attributes for light and dark. */
export function ScreenCode({ theme, name, source }: { theme: SiteTheme; name: string; source: string }) {
  return (
    <Disclosure summary="See the code">
      <div className="site-code">
        <CodeBlock caption={name} code={source} />
        <CodeBlock caption="index.html, light" code={tag(theme, false)} wrap />
        <CodeBlock caption="index.html, dark" code={tag(theme, true)} wrap />
      </div>
    </Disclosure>
  );
}
