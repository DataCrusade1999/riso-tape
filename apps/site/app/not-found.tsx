import { ThemeLayout } from "../lib/theme-layout";
import { Page, Section } from "@datacrusade1999/riso-tape/react";

export const metadata = { title: "Not found · riso-tape" };

// A root not-found has no route group, so it renders its own <html> (Overprint).
export default function NotFound() {
  return (
    <ThemeLayout theme="overprint">
      <Page as="main">
        <Section gap={false} aria-labelledby="h">
          <h1 id="h">Not found</h1>
          <p>
            There is no page at this address. Go to the <a href="/">riso-tape site</a>, the <a href="/storybook/">docs</a> or the{" "}
            <a href="/playground/">playground</a>.
          </p>
        </Section>
      </Page>
    </ThemeLayout>
  );
}
