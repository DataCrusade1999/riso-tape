import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { CodeBlock, Link } from "@datacrusade1999/riso-tape/react";
import { tokens } from "@datacrusade1999/riso-tape/tokens";
import { GettingStarted } from "../components/getting-started";
import { type Release, releases } from "../lib/release";
import { Text } from "./text";

const PKG = "@datacrusade1999/riso-tape";

export interface Guide {
  slug: string;
  name: string;
  group: "Start" | "Foundations" | "3D";
  lead: string;
  /** Called as a function too, to list its sections, so it uses no hooks. */
  Body: (props: object) => ReactNode;
}

export interface Section {
  id: string;
  title: string;
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

/** The headings of a guide, read from what it renders, so the lists of them can't fall behind. */
export function sections({ Body }: Guide): Section[] {
  const inside = (node: ReactNode): Section[] =>
    Children.toArray(node).flatMap((child) => {
      if (!isValidElement<{ id: string; title: string; children?: ReactNode }>(child)) return [];
      const { id, title, children } = child.props;
      if (child.type === Part) return [{ id, title }];
      if (child.type === GettingStarted) return [{ id: "get-started", title }];
      return inside(children);
    });
  return inside(Body({}));
}

/** WCAG contrast between two hex colours. */
export function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function Start() {
  return (
    <>
      <GettingStarted theme="overprint" title="Three steps" />
      <Part id="next" title="With Next.js">
        <p>
          Import the CSS once, in the root layout. Layout and display components render on the server; the ones people click or type in carry <code>&quot;use client&quot;</code> themselves, so a page can use them directly.
        </p>
        <CodeBlock
          caption="app/layout.tsx"
          code={`import "${PKG}/css/fonts/bricolage-grotesque.css";
import "${PKG}/css/tokens.css";
import "${PKG}/css/page.css";
import "${PKG}/react/styles.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`}
        />
      </Part>
      <Part id="tailwind" title="With Tailwind v4">
        <p>Set the layer order first. Then your utility classes win over the components, and the components win over Tailwind&apos;s reset.</p>
        <CodeBlock
          caption="app.css, with Tailwind"
          code={`@layer theme, base, riso-tape, components, utilities;
@import "tailwindcss";
@import "${PKG}/css/tokens.css";
@import "${PKG}/css/theme.css"; /* the tokens as Tailwind classes */
@import "${PKG}/css/page.css";
@import "${PKG}/react/styles.css";`}
        />
      </Part>
      <Part id="browsers" title="Browsers">
        <p>Chrome and Edge 111, Safari 16.4 and Firefox 128, or later.</p>
      </Part>
    </>
  );
}

const light = tokens.color.light;
const ON_PAPER: { name: string; role: string; hex: string; use: string }[] = [
  { name: "Navy", role: "--rt-color-text-primary", hex: light.text.primary, use: "All text" },
  { name: "Deep blue", role: "--rt-color-link-default", hex: light.link.default, use: "Links and helper text" },
  { name: "Dim", role: "--rt-color-text-disabled", hex: light.text.disabled, use: "Disabled and placeholder text" },
  { name: "Riso blue", role: "--rt-color-border-rule", hex: light.border.rule, use: "Rules, shadows and shapes, not small text" },
  { name: "Fluorescent pink", role: "--rt-color-shadow-confirm", hex: light.shadow.confirm, use: "The second ink: marks and underlines, never text" },
  { name: "Red", role: "--rt-color-state-down", hex: light.state.down, use: "Failures only, with navy text on it" },
];

function Colour() {
  return (
    <>
      <Part id="roles" title="Colours have jobs">
        <p>Use the role, not the ink: a role changes with the theme and with dark, and every pair a role is meant for is checked for contrast on each change. These are Overprint&apos;s, with their contrast on paper. Text needs 4.5.</p>
        <ul className="docs-rows">
          {ON_PAPER.map(({ name, role, hex, use }) => (
            <li key={role} className="docs-ink">
              <span className="docs-ink__swatch" style={{ background: hex }} aria-hidden="true" />
              <b>{name}</b>
              <span>{contrast(hex, light.surface.page).toFixed(1)} on paper</span>
              <span>{use}</span>
              <code>{role}</code>
            </li>
          ))}
        </ul>
      </Part>
      <Part id="rules" title="The rules">
        <ul className="docs-rows">
          <li>Pink never carries text. It is too light to read on paper, so it marks things instead.</li>
          <li>Red means a failure and nothing else, so one red mark on a calm page is seen at once.</li>
          <li>Overprint has no green. Working is the normal state and stays quiet.</li>
          <li>A status always has a word and a shape. Around one man in twelve can&apos;t rely on colour.</li>
          <li>
            <Text>Colour for groups in data comes from eight inks shared by every theme: see [Legend and swatches](legend).</Text>
          </li>
        </ul>
      </Part>
    </>
  );
}

const SIZES = ["h1", "h2", "h3", "lead", "body", "small"] as const;

function Type() {
  return (
    <>
      <Part id="one-face" title="One face for everything">
        <p>Bricolage Grotesque sets all text, from headings to helper lines. Load its file and nothing else is needed.</p>
        <ul className="docs-rows">
          {SIZES.map((size) => {
            const { fontSize, fontWeight, lineHeight } = tokens.typography.desktop[size];
            return (
              <li key={size} className="docs-type">
                <span style={{ fontSize: `min(${fontSize}, 11vw)`, fontWeight, lineHeight }}>Print it loud</span>
                <span>
                  <code>{size}</code>, {fontSize}
                </span>
              </li>
            );
          })}
        </ul>
      </Part>
      <Part id="display" title="One display face a page">
        <p>
          <Text>The one big name on a page can take a display face: Grenze Gotisch for most pages, and others for one job each, such as Sixtyfour for a counter. Pick one a page, at 40px or more; the hairline faces start at 56px. Load its file, set it on the page, and give the [Title](title) `face="display"`.</Text>{" "}
          <Link inline href="/type/">
            See every face at every size
          </Link>
        </p>
        <CodeBlock caption="A page with a display face" code={`@import "${PKG}/css/fonts/shrikhand.css";\n\n:root {\n  --rt-display-font: var(--rt-font-family-shrikhand);\n}`} />
      </Part>
      <Part id="indian" title="Indian scripts">
        <p>Eleven scripts have matching faces, from Devanagari to Ol Chiki, each in its own file. A page downloads a script&apos;s file only when that script is on it.</p>
        <CodeBlock caption="Hindi and Tamil" code={`@import "${PKG}/css/fonts/anek-devanagari.css";\n@import "${PKG}/css/fonts/anek-tamil.css";`} />
        <p>
          <Link inline href="/storybook/?path=/docs/foundations-indian-scripts--docs">
            Which file for which language, in Storybook
          </Link>
        </p>
      </Part>
    </>
  );
}

function Themes() {
  return (
    <>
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
          To follow the device&apos;s own setting,{" "}
          <Link inline external href="https://github.com/DataCrusade1999/riso-tape/blob/main/docs/tokens.md">
            copy the few lines in the token guide
          </Link>
          .
        </p>
      </Part>
      <Part id="grounds" title="Grounds">
        <p>A ground is what a section is printed on: plain paper, a dot screen, a wash of ink, or Bands&apos; Aurora. It sets the text, link, border and shadow colours that sit on it. Cards on a ground carry a second attribute, so they keep their own paper.</p>
        <CodeBlock caption="A section on a pink wash" code={`@import "${PKG}/css/grounds.css";\n\n<section data-rt-ground="wash-pink">\n  <div data-rt-ground-label>A card</div>\n</section>`} />
        <p>
          <Link inline href="/grounds/">
            See every ground
          </Link>
        </p>
      </Part>
    </>
  );
}

const DURATIONS = [
  { name: "hover", use: "A button lifts under the pointer" },
  { name: "press", use: "It drops into its shadow" },
  { name: "enter", use: "A dialog or a menu comes in" },
  { name: "exit", use: "And leaves, faster" },
  { name: "sheet", use: "A sheet comes up on a phone" },
] as const;

function Motion() {
  return (
    <>
      <Part id="short" title="Short, and only for a reason">
        <p>Motion says that something changed, or that a press was felt. Nothing bounces, pages don&apos;t slide, and nothing appears just because you scrolled. Gazette&apos;s charts are the one exception: they build once, when first seen.</p>
        <ul className="docs-rows">
          {DURATIONS.map(({ name, use }) => (
            <li key={name} className="docs-ink">
              <b>{tokens.motion.duration[name]}</b>
              <span>{use}</span>
              <code>{`--rt-motion-duration-${name}`}</code>
            </li>
          ))}
        </ul>
      </Part>
      <Part id="reduced" title="Reduced motion">
        <p>Every component follows the device&apos;s setting. Reels stop, charts show their final state, and numbers change without rolling. To offer your own switch, put the attribute on the page.</p>
        <CodeBlock caption="Turn motion off yourself" code={`<html data-reduce-motion="true">`} />
      </Part>
    </>
  );
}

function Tokens() {
  return (
    <>
      <Part id="what" title="Every value has a name">
        <p>Colours, sizes, spacing, borders, shadows and timings are tokens, built from one file into CSS variables, a Tailwind theme and a typed module. Style your own parts with them and they follow the theme too.</p>
        <CodeBlock caption="In CSS" code={`.card {\n  padding: var(--rt-space-24);\n  border: var(--rt-border-width-thin) solid var(--rt-color-border-strong);\n  background: var(--rt-color-surface-raised);\n}`} />
        <CodeBlock caption="In TypeScript" code={`import { tokens } from "${PKG}/tokens";\n\ntokens.space["24"]; // "${tokens.space["24"]}"`} />
      </Part>
      <Part id="space" title="Spacing">
        <ul className="docs-rows">
          {(["4", "8", "16", "24", "32", "48", "72"] as const).map((step) => (
            <li key={step} className="docs-space">
              <span style={{ inlineSize: `var(--rt-space-${step})` }} aria-hidden="true" />
              <b>{tokens.space[step]}</b>
              <code>{`--rt-space-${step}`}</code>
            </li>
          ))}
        </ul>
      </Part>
      <Part id="names" title="Names stay put">
        <p>
          A token isn&apos;t renamed or removed without a warning in the release notes first.{" "}
          <Link inline external href="https://github.com/DataCrusade1999/riso-tape/blob/main/docs/tokens.md">
            How tokens are named, added and retired
          </Link>
        </p>
      </Part>
    </>
  );
}

function Riso3D() {
  return (
    <>
      <Part id="gate" title="Ask before loading 3D">
        <p>
          <code>canRender3D()</code> says whether this device should get 3D at all. Phones, touch screens, reduced motion and browsers without WebGL say no. It imports nothing from three.js, so asking costs nothing.
        </p>
        <CodeBlock
          caption="hero.tsx"
          code={`"use client";
import { Cassette } from "${PKG}/react";
import { canRender3D } from "${PKG}/three/support";
import { lazy, Suspense, useEffect, useState } from "react";

const Cassette3D = lazy(() => import("./cassette-3d"));
const flat = <Cassette name="Side A" />;

export function Hero() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(canRender3D()), []);
  return ok ? <Suspense fallback={flat}><Cassette3D /></Suspense> : flat;
}`}
        />
        <p>Draw the flat version first and keep it as the fallback. The page has to say everything without the 3D.</p>
      </Part>
      <Part id="material" title="RisoMaterial">
        <p>A three.js material that prints any shape: flat ink, dots where it is in shade, and a second plate a little out of register. The shapes and the scene are yours.</p>
        <CodeBlock
          caption="cassette-3d.tsx"
          code={`import { useEffect, useRef } from "react";
import { BoxGeometry, Mesh, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { RisoMaterial } from "${PKG}/three";

export default function Cassette3D() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const renderer = new WebGLRenderer({ canvas: canvas.current!, alpha: true });
    const camera = new PerspectiveCamera(35, 2, 0.1, 50);
    camera.position.z = 12;
    const box = new Mesh(
      new BoxGeometry(5, 3, 1),
      new RisoMaterial({ ink: "#ff48b0", shade: "#0078bf" }),
    );
    box.rotation.set(0.3, -0.5, 0);
    renderer.render(new Scene().add(box), camera);
    return () => {
      box.geometry.dispose();
      box.material.dispose();
      renderer.dispose();
    };
  }, []);
  return <canvas ref={canvas} width={600} height={300} aria-hidden="true" />;
}`}
        />
        <p>
          <Link inline href="/playground/">
            See it on a spinning cassette
          </Link>
        </p>
      </Part>
    </>
  );
}

const RELEASES = "https://github.com/DataCrusade1999/riso-tape/releases";
const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** One item of a release: the numbers in it link to their pull requests. */
function Change({ children }: { children: string }) {
  return children.split(/(\(#\d+\)|`[^`]+`)/).map((part, i) => {
    const number = /^\(#(\d+)\)$/.exec(part)?.[1];
    if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    return number ? (
      <Link key={i} inline href={`https://github.com/DataCrusade1999/riso-tape/pull/${number}`}>{`#${number}`}</Link>
    ) : (
      part
    );
  });
}

export function Changelog({ all = releases }: { all?: Release[] }) {
  return (
    <>
      <p>
        Before 1.0 a minor version can change something you use. When it does, its migration note is here.{" "}
        <Link inline external href={RELEASES}>
          The same notes, with the signed files, are on GitHub
        </Link>
      </p>
      {all.map(({ version, date, sections }) => (
        <Part key={version} id={`v${version}`} title={version}>
          <p>
            <time dateTime={date}>{day.format(new Date(date))}</time>
          </p>
          {sections.map(({ title, items }) => (
            <Fragment key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>
                    <Change>{item}</Change>
                  </li>
                ))}
              </ul>
            </Fragment>
          ))}
        </Part>
      ))}
    </>
  );
}

export const GUIDES: Guide[] = [
  { slug: "start", name: "Get started", group: "Start", lead: "Install the package, load the CSS, use a component.", Body: Start },
  { slug: "changelog", name: "Changelog", group: "Start", lead: "What each version brought.", Body: Changelog },
  { slug: "colour", name: "Colour", group: "Foundations", lead: "Two inks on paper, and a job for every colour.", Body: Colour },
  { slug: "type", name: "Type", group: "Foundations", lead: "One face for all text, and one loud face a page.", Body: Type },
  { slug: "themes", name: "Themes and grounds", group: "Foundations", lead: "Three looks for the same components, each light and dark.", Body: Themes },
  { slug: "motion", name: "Motion", group: "Foundations", lead: "Fast, small, and off when people ask for that.", Body: Motion },
  { slug: "tokens", name: "Tokens", group: "Foundations", lead: "The values behind it all, for your own parts too.", Body: Tokens },
  { slug: "3d", name: "With three.js", group: "3D", lead: "The riso print look for three.js, on devices that can take it.", Body: Riso3D },
];
