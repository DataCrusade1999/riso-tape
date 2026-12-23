import { CodeBlock, Counter, Link, Title } from "@datacrusade1999/riso-tape/react";
import { tokens } from "@datacrusade1999/riso-tape/tokens";
// The list below shows every face, so this page loads them all. A page of your own loads one.
import "@datacrusade1999/riso-tape/css/fonts/bungee-shade.css";
import "@datacrusade1999/riso-tape/css/fonts/climate-crisis.css";
import "@datacrusade1999/riso-tape/css/fonts/danfo.css";
import "@datacrusade1999/riso-tape/css/fonts/jacquard-24.css";
import "@datacrusade1999/riso-tape/css/fonts/kablammo.css";
import "@datacrusade1999/riso-tape/css/fonts/rubik-distressed.css";
import "@datacrusade1999/riso-tape/css/fonts/rubik-wet-paint.css";
import "@datacrusade1999/riso-tape/css/fonts/shrikhand.css";
import "@datacrusade1999/riso-tape/css/fonts/tilt-prism.css";
import "@datacrusade1999/riso-tape/css/fonts/tilt-warp.css";
import { Part } from "./part";
import { Text } from "./text";

const PKG = "@datacrusade1999/riso-tape";
const SIZES = ["h1", "h2", "h3", "lead", "body", "small"] as const;

interface Face {
  name: string;
  /** Its token, in `--rt-font-family-…` and `--rt-display-face-…`. */
  family: Exclude<keyof typeof tokens.font.family, "text" | "mono">;
  least: keyof (typeof tokens)["display-face"];
  words: string;
  use: string;
  axes?: string;
  weight?: number;
  /** It has a shadow or facets of its own, so it takes no second ink. */
  plain?: boolean;
  /** Hard to read: the plain words stand beside it, and phones get only those. */
  hard?: boolean;
}

/** Every display face in the package. A test fails when one is missing. */
export const FACES: Face[] = [
  { name: "Grenze Gotisch", family: "grenze-gotisch", least: "grenze-gotisch", words: "riso-tape", weight: 800, use: "Identity: a name, a hero, the label on a cassette. The one to pick when in doubt." },
  { name: "Jacquard 24", family: "jacquard-24", least: "jacquard-24", words: "Tape deck", use: "Pixel blackletter, for labels on 3D things and heroes full of dots." },
  { name: "Rubik Distressed", family: "rubik-distressed", least: "rubik-distressed", words: "Release notes", use: "Worn ink, for archives, changelogs and release notes." },
  { name: "Shrikhand", family: "shrikhand", least: "shrikhand", words: "Side A", use: "Fat italic script, for stamps and the side of a tape." },
  { name: "Tilt Warp", family: "tilt-warp", least: "tilt-warp", words: "Loop it again", axes: '"XROT" -18, "YROT" 12', use: "Bouncy, for audio tools and playful pages. Its XROT and YROT axes at 0 give the plain cut." },
  { name: "Tilt Prism", family: "tilt-prism", least: "tilt-prism", words: "Pipeline", plain: true, use: "Faceted, for titles in 3D scenes. Its facets already overprint, so it takes no second ink." },
  { name: "Danfo", family: "danfo", least: "danfo", words: "All set", use: "Friendly moments: success, a first visit, an empty list." },
  { name: "Bungee Shade", family: "bungee-shade", least: "bungee-shade", words: "You are here", plain: true, use: "Signs that show the way. It has its own shadow, so no second ink." },
  { name: "Climate Crisis, 1979", family: "climate-crisis", least: "climate-crisis", words: "Signal lost", axes: '"YEAR" 1979', use: "The solid cut, for splashes on phones and wherever the melted one is too much." },
  { name: "Climate Crisis, 2050", family: "climate-crisis", least: "climate-crisis-melted", words: "Signal lost", axes: '"YEAR" 2050', hard: true, use: "Melted, for a missing page, being offline and errors." },
  { name: "Kablammo", family: "kablammo", least: "kablammo", words: "New", hard: true, use: "A burst stamp, and only ever decoration." },
  { name: "Rubik Wet Paint", family: "rubik-wet-paint", least: "rubik-wet-paint", words: "Spooky season", hard: true, use: "Dripping. For one season a year." },
];

export function Type() {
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
          <Text>The one big name on a page can take a display face. Pick one by what the page is for, load its file, set it on the page, and give the [Title](title) `face="display"`. A second display face is a mistake; this page shows them all only so that you can choose.</Text>
        </p>
        <CodeBlock caption="A page with a display face" code={`@import "${PKG}/css/fonts/shrikhand.css";\n\n:root {\n  --rt-display-font: var(--rt-font-family-shrikhand);\n}`} />
      </Part>
      <Part id="faces" title="Every display face">
        <p>Each is shown a quarter larger than its least size. Below that, use the text face at its heaviest and narrowest.</p>
        <ul className="docs-faces">
          {FACES.map(({ name, family, least, words, use, axes, weight = 400, plain, hard }) => (
            <li key={name}>
              <div className="docs-faces__words" aria-hidden="true" data-hard={hard}>
                <Title
                  as="h3"
                  size="heading"
                  look="bright"
                  face="display"
                  plain={plain}
                  style={{ "--rt-display-font": `var(--rt-font-family-${family})`, fontSize: `calc(var(--rt-display-face-${least}) * 1.25)`, fontVariationSettings: axes, fontWeight: weight } as React.CSSProperties}
                >
                  {words}
                </Title>
              </div>
              {hard && <p className="docs-faces__plain">{words}</p>}
              <h3>{name}</h3>
              <p>{use}</p>
              <p>
                {tokens["display-face"][least]} or more.{hard && " Hard to read, so the words stand beside it in the text face, and phones get only those."}
              </p>
            </li>
          ))}
        </ul>
      </Part>
      <Part id="readouts" title="Sixtyfour for numbers">
        <p>
          <Text>Counters and clocks take Sixtyfour, on any page, beside its display face. It may go down to 20px. Where it moves, it does so at 40px or more, and stands still on phones and when people ask for less motion. The [Counter](counter) does all that with `variant="readout"`.</Text>
        </p>
        <dl className="docs-readout">
          <Counter label="Queries today" value={48213} variant="readout" size="xl" />
        </dl>
      </Part>
      <Part id="your-type" title="In parts of your own">
        <ul>
          <li>
            <Text>Every face and its least size is a token: `--rt-font-family-shrikhand` and `--rt-display-face-shrikhand`.</Text>
          </li>
          <li>Six words or fewer, for a mark, a hero, a section&apos;s title or a big number. Never for text, buttons, labels or tables.</li>
          <li>Check that the face has every letter and sign you print: names, digits, a colon, a percent sign.</li>
          <li>In 3D, draw the words only after their face has loaded.</li>
        </ul>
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
