// With several root layouts (route groups) and no app/layout.tsx, this is the 404 document:
// it renders the whole <html>, so it imports the stylesheets itself. Overprint, in the look the reader chose.
import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";
import "@datacrusade1999/riso-tape/css/fonts/sixtyfour.css";
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/css/page.css";
import "@datacrusade1999/riso-tape/css/grounds.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import { Page, Section } from "@datacrusade1999/riso-tape/react";
import { layoutMeta } from "../lib/page-meta";
import { WEAR_FIRST } from "../lib/themes";

export const metadata = { ...layoutMeta("overprint"), title: "Not found · riso-tape" };

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: WEAR_FIRST }} />
        <Page as="main">
          <Section gap={false} aria-labelledby="h">
            <h1 id="h">Not found</h1>
            <p>
              There is no page at this address. Go to the <a href="/">riso-tape site</a>, the <a href="/docs/">docs</a> or the{" "}
              <a href="/playground/">playground</a>.
            </p>
          </Section>
        </Page>
      </body>
    </html>
  );
}
