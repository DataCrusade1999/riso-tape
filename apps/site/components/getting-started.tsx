import { CodeBlock } from "@datacrusade1999/riso-tape/react";
import type { SiteTheme } from "../lib/theme-layout";

const CSS = `@import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
@import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";
@import "@datacrusade1999/riso-tape/css/tokens.css";
@import "@datacrusade1999/riso-tape/css/grounds.css"; /* optional */
@import "@datacrusade1999/riso-tape/react/styles.css";`;

const COMPONENT = `import { Button } from "@datacrusade1999/riso-tape/react";

export function Save() {
  return <Button>Save</Button>;
}`;

interface Step {
  title: string;
  body: string;
  caption: string;
  code: string;
}

function steps(theme: SiteTheme): Step[] {
  const list: Step[] = [
    { title: "Install the package", body: "One package: tokens, fonts, grounds and the React components.", caption: "Terminal", code: "npm install @datacrusade1999/riso-tape" },
    { title: "Import the CSS, in this order", body: "The faces, the tokens, the grounds if you use them, then the component styles, once.", caption: "app.css", code: CSS },
    { title: "Use a component", body: "Components import no CSS and take plain props.", caption: "save.tsx", code: COMPONENT },
  ];
  if (theme !== "overprint") {
    list.push({
      title: "Switch the theme on",
      body: `Put the attribute on the page, or on one section to theme only that part. ${theme === "bands" ? "Bands" : "Gazette"} swaps the colour roles, so every component recolours.`,
      caption: "index.html",
      code: `<html lang="en" data-theme="${theme}">`,
    });
  }
  return list;
}

/** The three steps to a working install (a fourth, the theme attribute, for Bands and Gazette). */
export function GettingStarted({ theme }: { theme: SiteTheme }) {
  return (
    <section className="site-steps" aria-labelledby="get-started">
      <div>
        <h2 id="get-started">Get started</h2>
        <p className="site-sub">Each block copies as it is. React 19 for the components; the CSS works without React.</p>
      </div>
      <ol className="site-steps__list">
        {steps(theme).map((step, i) => (
          <li className="site-step" key={step.caption}>
            <span className="site-step__num" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3>
                <span className="rt-visually-hidden">Step {i + 1}: </span>
                {step.title}
              </h3>
              <p>{step.body}</p>
            </div>
            <CodeBlock caption={step.caption} code={step.code} />
          </li>
        ))}
      </ol>
    </section>
  );
}
