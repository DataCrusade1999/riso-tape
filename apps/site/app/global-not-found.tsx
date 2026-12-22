// With several root layouts (route groups) and no app/layout.tsx, this is the 404 document:
// it renders the whole <html>, so it imports the stylesheets itself. Overprint, no data-theme.
import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";
import "@datacrusade1999/riso-tape/css/fonts/sixtyfour.css";
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/css/page.css";
import "@datacrusade1999/riso-tape/css/grounds.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import { Page, Section } from "@datacrusade1999/riso-tape/react";

export const metadata = { title: "Not found · riso-tape", icons: { icon: { url: "/favicon-overprint.svg", type: "image/svg+xml" } } };

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <Page as="main">
          <Section gap={false} aria-labelledby="h">
            <h1 id="h">Not found</h1>
            <p>
              There is no page at this address. Go to the <a href="/">riso-tape site</a>, the <a href="/storybook/">docs</a> or the{" "}
              <a href="/playground/">playground</a>.
            </p>
          </Section>
        </Page>
      </body>
    </html>
  );
}
