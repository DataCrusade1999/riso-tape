# @datacrusade1999/riso-tape

The riso-tape design system: tokens as CSS variables, a Tailwind v4 theme and a typed JS module, section grounds, React components, and optional three.js building blocks. Three themes share them: Overprint (the default), Bands and Gazette. Tokens are built from `tokens/tokens.json` at the repo root with Style Dictionary 5. Install with `npm install @datacrusade1999/riso-tape`.

Docs: <https://riso-tape.ashutosh-pandey.is-a.dev/docs/>. Try it in the browser: <https://riso-tape.ashutosh-pandey.is-a.dev/play/>. Questions and bug reports: [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions).

## What it outputs

| Import | What it is |
|---|---|
| `@datacrusade1999/riso-tape/css/tokens.css` | Every token as a `--rt-*` variable. `:root` holds Overprint and the theme-independent tokens, among them the eight shared data inks (`--rt-data-ink-*`). `[data-theme="dark"]`, `[data-theme="bands"]` and `[data-theme="gazette"]` swap the colour roles, on the page or on one section, and `data-scheme="dark"` beside `bands` or `gazette` gives its dark form; `[data-theme="light"]` turns a section of a dark page back. Aliases stay `var(--rt-...)` references. |
| `@datacrusade1999/riso-tape/css/theme.css` | A Tailwind v4 `@theme inline` block mapping tokens to `--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--shadow-*` and `--ease-*`, each pointing at a `--rt-*` variable, plus a plain `@theme` block with literal `--breakpoint-*` values. |
| `@datacrusade1999/riso-tape/css/fonts/<face>.css` | Self-hosted `@font-face` rules for one face (woff2, Latin and Latin Extended unless named for a script, `font-display: swap`), named as the tokens name it. Faces: `bricolage-grotesque` (opsz, wdth, wght), `sixtyfour` (BLED, SCAN), `grenze-gotisch` (wght), `climate-crisis` (YEAR), `tilt-warp` (XROT, YROT), and the static `tilt-prism`, `danfo`, `kablammo`, `jacquard-24`, `rubik-wet-paint`, `rubik-distressed`, `shrikhand`, `bungee-shade`. Indian scripts, each file holding that script alone: `anek-devanagari`, `anek-bangla`, `anek-tamil`, `anek-telugu`, `anek-gujarati`, `anek-gurmukhi`, `anek-kannada`, `anek-malayalam`, `anek-odia` (weights; add `-wdth` to the name for the width axis too), `noto-nastaliq-urdu` and `noto-sans-ol-chiki`. Files from Fontsource, each under the SIL Open Font License 1.1 (`dist/fonts/*.LICENSE.txt`). |
| `@datacrusade1999/riso-tape/css/grounds.css` | Opt-in grounds per section: `data-rt-ground="<name>"` gives a section its surface and the text, link, border and shadow colours that sit on it. |
| `@datacrusade1999/riso-tape/css/page.css` | Opt-in styles for the page itself: `html` takes the theme's ground, ink and text face, `body` loses the browser margin. In the `riso-tape` cascade layer, so a ground on `<body>` and your own unlayered CSS win. |
| `@datacrusade1999/riso-tape/react` | React 19 components (Radix for behaviour only), typed. They import no CSS. `react` and `react-dom` are optional peer dependencies. |
| `@datacrusade1999/riso-tape/react/styles.css` | All component CSS in one file, inside a `riso-tape` cascade layer, so your own unlayered CSS wins. |
| `@datacrusade1999/riso-tape/tokens` | ESM module with `tokens`, a nested object of resolved values, and its `.d.ts`. |
| `@datacrusade1999/riso-tape/tokens.json` | The source file, copied unchanged. |
| `@datacrusade1999/riso-tape/three` | Optional three.js building blocks: `RisoMaterial` (the riso print look as a material for any geometry) and `canRender3D`. Needs `three` (optional peer dependency, tested against 0.187). |
| `@datacrusade1999/riso-tape/three/support` | `canRender3D` alone. It imports nothing from three, so it can run in your main bundle before you decide to load three. |

`css/theme.css` has no values of its own, so load `css/tokens.css` with it.

## Use

```css
/* The layer order first, so Tailwind's base styles don't override riso-tape's */
@layer theme, base, riso-tape, components, utilities;

/* Bricolage Grotesque plus the one display face the page uses */
@import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
@import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";

@import "@datacrusade1999/riso-tape/css/tokens.css";
@import "@datacrusade1999/riso-tape/css/page.css";

@import "tailwindcss";
@import "@datacrusade1999/riso-tape/css/theme.css";
```

```ts
import { tokens } from "@datacrusade1999/riso-tape/tokens";

tokens.ink.blue;                    // "#0078bf"
tokens.color.light.text.primary;    // "#1d2340"
```

### React components

Load the stylesheet once, after the tokens (and after `grounds.css` if you use grounds), then import components:

```css
@import "@datacrusade1999/riso-tape/css/tokens.css";
@import "@datacrusade1999/riso-tape/css/page.css";
@import "@datacrusade1999/riso-tape/css/grounds.css"; /* optional */
@import "@datacrusade1999/riso-tape/react/styles.css";
```

```tsx
import { Button, Page, Section } from "@datacrusade1999/riso-tape/react";
```

With Tailwind v4, Next.js or Vite, see the [setup guides in the repo README](https://github.com/DataCrusade1999/riso-tape#use-it-today). Every component family has a docs page at <https://riso-tape.ashutosh-pandey.is-a.dev/docs/>, and its props and states are in the Storybook at <https://riso-tape.ashutosh-pandey.is-a.dev/storybook/>.

### Themes and grounds

Overprint is the default. Put `data-theme="bands"` or `data-theme="gazette"` on `<html>`, or on one element to theme just that part; every component recolours. Grounds are per section:

```html
<section data-rt-ground="aurora">
  <div data-rt-ground-label>…</div>
</section>
```

`data-rt-ground-label` keeps cards and fields on paper. The data components (`ShareBar`, `CompareBar`, `DeltaBar`, `UnitGrid`, `SmallMultiples`, `TimeSeries`, `ShapeMap`, and `Legend` and `Swatch` for a chart of your own) were drawn for Gazette and work in every theme.

### Optional 3D

Nothing 3D loads unless you import it. Gate first, then lazy-load your own scene:

```ts
import { canRender3D } from "@datacrusade1999/riso-tape/three/support";

if (canRender3D()) {
  const { mountScene } = await import("./scene"); // your code; it imports three and riso-tape/three
  mountScene();
}
```

`canRender3D({ minWidth })` passes on a viewport of at least `minWidth` (default 900px) with a fine pointer that can hover, no reduced motion, no Save-Data, 4 GB of memory and 4 cores where reported, and WebGL2. Keep your 2D build when it fails.

`RisoMaterial` is a plain three.js `ShaderMaterial`: one printing plate, where lighting only decides how many ordered-dither dots print. Use it on any geometry, with any colours:

```ts
import { RisoMaterial } from "@datacrusade1999/riso-tape/three";

const shell = new RisoMaterial({ ink: "#ff48b0", shade: "#1d2340", density: 1.9, offset: [2.5, -2.5] });
const overprint = new RisoMaterial({ ink: "#0078bf", multiply: true, tone: 0.35 });
```

Options: `ink` (default token blue), `shade` (dot colour in solid mode; by default the dots follow the ink), `multiply` (overprint onto what is already drawn), `halftone` (print only the dots), `tone` (fixed shade 0 to 1 instead of lighting), `density`, `offset` (misregistration in CSS px), `dot` (dither cell in CSS px, default 2, scaled by the pixel ratio; 6 prints a bold pattern for large objects), `lightDirection`, `side`. Each is also a property you can change later; `ink`, `offset` and `lightDirection` change in place (`material.ink.set(...)`), and `shade` is assigned (`material.shade = "#1d2340"`, or `null` to follow the ink). The dark-theme palette is `tokens.dither.shader["palette-dark"]` in `./tokens`.

In React Three Fiber, register it once and use it as JSX:

```tsx
import { extend, type ThreeElement } from "@react-three/fiber";
import { RisoMaterial } from "@datacrusade1999/riso-tape/three";

extend({ RisoMaterial });
declare module "@react-three/fiber" {
  interface ThreeElements { risoMaterial: ThreeElement<typeof RisoMaterial> }
}

<mesh><torusGeometry /><risoMaterial ink="#ff48b0" multiply offset={[3, -2]} /></mesh>
```

three changes its API in minor versions, so the peer range has no ceiling (one would fail installs on newer three). Each three update reaches this repo as a Dependabot bump of the dev dependency and runs through the tests before a release. That catches API and type breaks, and a browser test draws `RisoMaterial` with WebGL to catch shader breaks. The playground builds with its own lockfile, and CI fails when its three differs from the version the tests used, so a bump reaches a real scene too.

Notes on the Tailwind mapping:

- Spacing is left to Tailwind's default 4px scale, so `p-4` is 16px as in any Tailwind project (until 0.2.0 the theme renamed the steps by pixels and `p-16` was 16px). Every riso-tape spacing step has a default utility: `p-0.5` 2px, `p-1` 4px, `p-2` 8px, `p-3` 12px, `p-4` 16px, `p-5` 20px, `p-6` 24px, `p-8` 32px, `p-10` 40px, `p-12` 48px, `p-14` 56px, `p-16` 64px, `p-18` 72px. The `--rt-space-*` variables in `tokens.css` keep the pixel names.
- `text-h1` and the other type roles use the desktop sizes, with line height, weight and letter spacing. The mobile sizes are `--rt-typography-mobile-*` in `tokens.css`.
- Breakpoints are literal because `var()` does not work in a media query.
- No `--animate-*` entries: no token describes keyframes.

## Build and check

From the repo root:

```
npm install
npm run build     # writes packages/core/dist
npm test          # rebuilds, then runs the vitest suite
npm run check     # typecheck, build, contrast check, tests
```

The contrast check is `packages/core/scripts/contrast.mjs`. It reads the pairs in `contrast-pairs.json` (the table in `DESIGN.md` section 2.3 and the dark paragraph after it, as token paths), computes WCAG 2.x ratios from the resolved token values, prints a table and exits 1 if a gated pair is below its minimum or a ratio no longer matches the one the spec prints. Pairs marked `banned` are printed but not gated. Run it on another list with `node scripts/contrast.mjs path/to/pairs.json`.
