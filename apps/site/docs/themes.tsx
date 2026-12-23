import { CodeBlock, Link, Panel, ShareBar } from "@datacrusade1999/riso-tape/react";
import { BackgroundPicker } from "./background-picker";
import { BACKGROUNDS } from "./backgrounds";
import { Part } from "./part";

const PKG = "@datacrusade1999/riso-tape";

const SEGMENTS = [
  { label: "Kites", slot: 3, value: 27 },
  { label: "Herons", slot: 7, value: 19 },
  { label: "Wrens", slot: 6, value: 9 },
] as const;

export function Themes() {
  return (
    <>
      <Part id="every-background" title="Every background">
        <p>Pick a theme, light or dark, then a background. The sample is the real components, and the numbers come from the tokens.</p>
        <BackgroundPicker backgrounds={BACKGROUNDS} />
      </Part>
      <Part id="three" title="Three themes">
        <ul className="docs-rows">
          <li>
            <b>Overprint</b>, the default. Two inks on calm paper: docs, dashboards, blogs, anything people read for long.
          </li>
          <li>
            <b>Bands</b>. Loud colour for one moment: a launch, a sign-up, a celebration.
          </li>
          <li>
            <b>Gazette</b>. Quiet chrome for dense data: results, rankings, big tables and maps.
          </li>
        </ul>
        <p>Set the theme on the page, or on one section. The colour roles change under it, so every component follows. Use one theme a page; a Bands section for a launch banner is the one exception.</p>
        <CodeBlock caption="index.html" code={`<html lang="en" data-theme="gazette">`} />
      </Part>
      <Part id="dark" title="Dark">
        <p>Every theme has a dark form. It is on only where you ask for it.</p>
        <CodeBlock caption="Dark, in each theme" code={`<html data-theme="dark">                       <!-- Overprint -->\n<html data-theme="bands" data-scheme="dark">\n<html data-theme="gazette" data-scheme="dark">`} />
        <p>
          <code>data-rt-night</code> beside it asks for another dark background. In Gazette, <code>data-rt-page</code> asks for another light page and brings the dark one that goes with it.
        </p>
        <p>
          To follow the device&apos;s own setting,{" "}
          <Link inline external href="https://github.com/DataCrusade1999/riso-tape/blob/main/docs/tokens.md">
            copy the few lines in the token guide
          </Link>
          .
        </p>
      </Part>
      <Part id="dark-data" title="Data in dark Gazette">
        <p>The darkest data inks vanish on a dark page, so a chart, a map or a table with groups keeps a light sheet: give its panel the light theme. On the dark panel itself every shape needs an outline to be seen, and the inks look dimmer. That form is there if you want it.</p>
        <div className="docs-paper docs-sample docs-sheets" data-theme="gazette" data-scheme="dark">
          <Panel data-theme="gazette">
            <ShareBar title="On a light sheet" unit="seats" segments={SEGMENTS} />
          </Panel>
          <Panel>
            <ShareBar title="Outlined, on the panel" unit="seats" segments={SEGMENTS} />
          </Panel>
        </div>
        <CodeBlock caption="A light sheet on a dark page" code={`<Panel data-theme="gazette">\n  <ShareBar title="Seats" unit="seats" segments={segments} />\n</Panel>`} />
      </Part>
      <Part id="grounds" title="Grounds">
        <p>A ground is what a section is printed on: plain paper, a dot screen, a wash of ink, or Bands&apos; Aurora. It sets the text, link, border and shadow colours that sit on it. Cards on a ground carry a second attribute, so they keep their own paper.</p>
        <CodeBlock caption="A section on a pink wash" code={`@import "${PKG}/css/grounds.css";\n\n<section data-rt-ground="wash-pink">\n  <div data-rt-ground-label>A card</div>\n</section>`} />
        <p>One page can change ground from section to section: the hero on paper, a band of cards on a blue wash, a live strip on pink, a dark list on overprint, the footer on sunk. A few rules keep that calm:</p>
        <ul>
          <li>The hero and long reading stay on paper.</li>
          <li>No two neighbours share a ground, other than paper.</li>
          <li>One pink and one blue section a page, at most.</li>
          <li>A ground runs the full width, edge to edge.</li>
        </ul>
        <p>On a dark page, a section with a light ground takes its light theme as well, so what sits on it can be read.</p>
        <p>
          For parts of your own, use the ground&apos;s own colours: <code>--rt-ground-text</code>, <code>--rt-ground-link</code>, <code>--rt-ground-border</code>, <code>--rt-ground-shadow</code> and <code>--rt-ground-blend</code>.
        </p>
      </Part>
      <Part id="own-colour" title="Your own colour">
        <p>Any flat colour can be a ground: set it on the section and pick the inks that go on it. The package checks its own grounds, so check that words on yours reach 4.5.</p>
        <div className="docs-sheets">
          <div className="docs-paper docs-sample" data-theme="light" data-rt-ground="custom-light" style={{ "--rt-ground-surface": "#efe9df" } as React.CSSProperties}>
            <p>
              <b>custom-light</b>: navy words and <Link inline href="#own-colour">deep blue links</Link>, here on a warm stock.
            </p>
          </div>
          <div className="docs-paper docs-sample" data-theme="light" data-rt-ground="custom-dark" style={{ "--rt-ground-surface": "#2b2d42" } as React.CSSProperties}>
            <p>
              <b>custom-dark</b>: paper words and <Link inline href="#own-colour">sky links</Link>, here on slate.
            </p>
          </div>
        </div>
        <CodeBlock caption="A warm stock" code={`<section data-rt-ground="custom-light" style="--rt-ground-surface: #efe9df">`} />
      </Part>
    </>
  );
}
