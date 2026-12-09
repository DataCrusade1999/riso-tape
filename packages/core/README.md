# @datacrusade1999/riso-tape

The riso-tape design tokens as CSS variables, a Tailwind v4 theme and a typed JS module. Built from `tokens/tokens.json` at the repo root with Style Dictionary 5. Install with `npm install @datacrusade1999/riso-tape`.

Docs and live playground: <https://ashutosh-pandey.is-a.dev/>. Questions and bug reports: [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions).

## What it outputs

| Import | What it is |
|---|---|
| `@datacrusade1999/riso-tape/css/tokens.css` | Every token as a `--rt-*` variable. `:root` holds the light theme and the theme-independent tokens. `[data-theme="dark"]` overrides the semantic colour roles (dark is specified, not shipped). Aliases stay `var(--rt-...)` references. |
| `@datacrusade1999/riso-tape/css/theme.css` | A Tailwind v4 `@theme inline` block mapping tokens to `--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--shadow-*` and `--ease-*`, each pointing at a `--rt-*` variable, plus a plain `@theme` block with literal `--breakpoint-*` values. |
| `@datacrusade1999/riso-tape/css/fonts/<face>.css` | Self-hosted `@font-face` rules for one face (woff2, Latin and Latin Extended, `font-display: swap`), named as the tokens name it. Faces: `bricolage-grotesque` (opsz, wdth, wght), `sixtyfour` (BLED, SCAN), `grenze-gotisch` (wght), `climate-crisis` (YEAR), `tilt-warp` (XROT, YROT), and the static `tilt-prism`, `danfo`, `kablammo`, `jacquard-24`, `rubik-wet-paint`, `rubik-distressed`, `shrikhand`, `bungee-shade`. Files from Fontsource, each under the SIL Open Font License 1.1 (`dist/fonts/*.LICENSE.txt`). |
| `@datacrusade1999/riso-tape/tokens` | ESM module with `tokens`, a nested object of resolved values, and its `.d.ts`. |
| `@datacrusade1999/riso-tape/tokens.json` | The source file, copied unchanged. |

`css/theme.css` has no values of its own, so load `css/tokens.css` with it.

## Use

```css
/* Bricolage Grotesque plus the one display face the page uses */
@import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
@import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";

@import "@datacrusade1999/riso-tape/css/tokens.css";

@import "tailwindcss";
@import "@datacrusade1999/riso-tape/css/theme.css";
```

```ts
import { tokens } from "@datacrusade1999/riso-tape/tokens";

tokens.ink.blue;                    // "#0078bf"
tokens.color.light.text.primary;    // "#1d2340"
```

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
npm run check     # build, contrast check, tests
```

The contrast check is `packages/core/scripts/contrast.mjs`. It reads the pairs in `contrast-pairs.json` (the table in `DESIGN.md` section 2.3 and the dark paragraph after it, as token paths), computes WCAG 2.x ratios from the resolved token values, prints a table and exits 1 if a gated pair is below its minimum or a ratio no longer matches the one the spec prints. Pairs marked `banned` are printed but not gated. Run it on another list with `node scripts/contrast.mjs path/to/pairs.json`.
