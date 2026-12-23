<a href="https://riso-tape.ashutosh-pandey.is-a.dev/"><img src="docs/readme/hero.png" alt="riso-tape in its default Overprint theme: blue and fluorescent pink ink on cool paper, like a two-colour risograph" width="100%"></a>

<p align="center">
  <a href="https://riso-tape.ashutosh-pandey.is-a.dev/docs/"><b>Docs</b></a> ·
  <a href="https://riso-tape.ashutosh-pandey.is-a.dev/play/"><b>Code editor</b></a> ·
  <a href="https://riso-tape.ashutosh-pandey.is-a.dev/storybook/"><b>Storybook</b></a> ·
  <a href="https://riso-tape.ashutosh-pandey.is-a.dev/showcase/"><b>3D showcase</b></a> ·
  <a href="https://riso-tape.ashutosh-pandey.is-a.dev/docs/type/"><b>Type specimen</b></a> ·
  <a href="DESIGN.md"><b>The spec</b></a>
</p>

<p align="center">
  <a href="https://github.com/DataCrusade1999/riso-tape/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/DataCrusade1999/riso-tape?label=release"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/DataCrusade1999/riso-tape"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/DataCrusade1999/riso-tape"><img alt="OpenSSF Scorecard" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.scorecard.dev%2Fprojects%2Fgithub.com%2FDataCrusade1999%2Friso-tape%3Fbadge%3D1&amp;query=%24.score&amp;label=openssf%20scorecard&amp;color=0078bf"></a>
  <a href="https://www.bestpractices.dev/projects/17777"><img alt="OpenSSF Best Practices" src="https://www.bestpractices.dev/projects/17777/badge"></a>
</p>

Most design systems look like software. **riso-tape looks like print.** It is a design system built on printing: hard offset shadows instead of blur, dither dots, type a hair out of register, and a status that always shows a word and a shape, never colour alone. Then it moves: live charts stream, counters tick, and on desktop a cassette spins in 3D.

One foundation (type, layout, motion, accessibility, components) wears three themes. Pick one with a single attribute, and every component recolours.

## Three themes, one system

<img src="docs/readme/themes.png" alt="The three themes stacked. Overprint: a blue wordmark with a pink ghost on cool dotted paper, with Live, Down and Stale chips, a blue button and a blue and pink bar chart. Bands: a navy wordmark with coral and teal shadows on a pink, peach and lilac Aurora ground, with a teal Live chip, a coral Failed chip, and an ultraviolet button wearing a gold Free sticker. Gazette: a blackletter nameplate on a pink-to-paper-to-aqua gradient, with a share bar of four groups in saffron, sky, red and green plus dotted Others, a legend, a Final count chip and a carbon Download CSV button" width="100%">

### Which theme should I use?

**Not sure? Start with Overprint.** It is the default, it is shipped, and it suits most pages. Switch only when the page has a job Overprint is not built for:

| If your page is | Use | Because |
|---|---|---|
| Docs, a blog, a portfolio, a status page, a dashboard people watch all day, anything printed | **Overprint** | Two inks on calm paper stay easy to read for hours, and print well |
| A launch, a sign-up, onboarding, pricing, a drop, a celebration | **Bands** | Big colour, stickers and confetti make one moment feel special and get the click |
| Results, rankings, big tables, maps, a research or data tool | **Gazette** | Quiet chrome leaves colour to the data: eight inks keep up to eight groups apart |

<table>
<tr><th></th><th>Overprint</th><th>Bands</th><th>Gazette</th></tr>
<tr><td><b>Feels</b></td><td>Quiet, printed</td><td>Loud, warm, playful</td><td>Dense, careful, neutral</td></tr>
<tr><td><b>Ground</b></td><td>Cool paper with dither dots</td><td>The glowing Aurora gradient, paper panels</td><td>A spearmint page, a split-fountain hero, raised paper</td></tr>
<tr><td><b>Colour</b></td><td>Blue and fluorescent pink ink</td><td>Teal, gold, coral, magenta and Nile blue bands</td><td>Carbon and press blue; eight inks for data only</td></tr>
<tr><td><b>Avoid for</b></td><td>Loud marketing moments</td><td>Pages read for hours, dense dashboards, print</td><td>Long prose and marketing</td></tr>
<tr><td><b>Turn it on</b></td><td>Default, nothing to set</td><td><code>data-theme="bands"</code></td><td><code>data-theme="gazette"</code></td></tr>
<tr><td><b>Status</b></td><td>Shipped</td><td>Shipped</td><td>Shipped</td></tr>
</table>

**One theme per page.** The one blend the spec allows is Bands for a marketing moment inside an Overprint product, such as a launch banner: put `data-theme="bands"` on that section only. Gazette's eight data inks are shared by every theme, so an Overprint page can chart the same groups in the same colours without switching to Gazette.

The full rules are in the spec: Overprint in [`DESIGN.md`](DESIGN.md) 1 to 12, Bands in 13, Gazette in 14. All three ship today, each with a dark form.

## Use it today

The tokens ship now: **1029 of them**, from one [W3C Design Tokens](tokens/tokens.json) file, as CSS variables, a Tailwind v4 theme and a typed JavaScript module. [docs/tokens.md](docs/tokens.md) says how they are named, tiered, added and deprecated.

```sh
npm install @datacrusade1999/riso-tape
```

```css
/* The layer order first, so Tailwind's base styles don't override riso-tape's */
@layer theme, base, riso-tape, components, utilities;

/* The faces, self-hosted: Bricolage Grotesque plus the page's one display face */
@import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
@import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";

/* CSS variables: Overprint in :root, Bands and Gazette under [data-theme="bands"] and [data-theme="gazette"] */
@import "@datacrusade1999/riso-tape/css/tokens.css";

/* The page itself: its ground, ink and text face, and no browser margin. Leave it out if your app sets these */
@import "@datacrusade1999/riso-tape/css/page.css";

/* Tailwind v4: a @theme block built from the same tokens */
@import "tailwindcss";
@import "@datacrusade1999/riso-tape/css/theme.css";

/* Optional: grounds other than cool paper, per section */
@import "@datacrusade1999/riso-tape/css/grounds.css";
```

```js
import { tokens } from "@datacrusade1999/riso-tape/tokens"; // typed, resolved values
```

### React components

The components (`@datacrusade1999/riso-tape/react`, React 19, Radix for behaviour only) import no CSS. Load the one stylesheet once, after the tokens (and after `grounds.css` if you use section grounds):

```css
@import "@datacrusade1999/riso-tape/css/tokens.css";
@import "@datacrusade1999/riso-tape/css/page.css";
@import "@datacrusade1999/riso-tape/css/grounds.css"; /* optional */
@import "@datacrusade1999/riso-tape/react/styles.css";
```

Every component rule sits in a `riso-tape` cascade layer, so your own unlayered CSS always wins. With Tailwind v4, declare the layer order once, before any import, so the components override Preflight but your utility classes still override the components:

```css
@layer theme, base, riso-tape, components, utilities;
@import "tailwindcss";
@import "@datacrusade1999/riso-tape/css/tokens.css";
@import "@datacrusade1999/riso-tape/css/page.css";
@import "@datacrusade1999/riso-tape/react/styles.css";
```

```tsx
import { Button, Grid, GridItem, Link, Page, Section } from "@datacrusade1999/riso-tape/react";

export default function Home() {
  return (
    <Page>
      <Section>
        <Grid>
          <GridItem span={{ md: "full", lg: "wide" }}>
            <Button variant="primary">Save changes</Button>
            <Link href="https://example.com" external target="_blank">Docs</Link>
          </GridItem>
        </Grid>
      </Section>
    </Page>
  );
}
```

Layout components render on the server; interactive ones carry `"use client"`, so they work in Next.js Server Components without a wrapper. Each component family has a [docs page](https://riso-tape.ashutosh-pandey.is-a.dev/docs/) with a live example you can change in the [code editor](https://riso-tape.ashutosh-pandey.is-a.dev/play/); its props, states and common mistakes are in [Storybook](https://riso-tape.ashutosh-pandey.is-a.dev/storybook/).

Every export is listed in the [package README](packages/core/README.md).

### Themes and grounds

Overprint is the default; nothing to set. For Bands, put `data-theme="bands"` on `<html>` (or on any element, to theme just that part). The roles swap under it, so every component recolours, and the few Bands-only looks (the stacked panel shadow, the call to action, the band-fill loader) switch on with it:

```html
<html lang="en" data-theme="bands">
```

Overprint also has a dark form, `data-theme="dark"`: paper and sky words on a deep overprint blue. It turns on only where you ask for it, `data-theme="light"` turns a section of a dark page back, and [docs/tokens.md](docs/tokens.md#the-dark-theme) has the few lines that follow the device's setting.

Gazette switches the same way, with `data-theme="gazette"`. Its colour roles, contrast gate, grounds, the shared data inks, the existing components' Gazette looks, the chart motion, the data charts, the research table and the Indian-script faces have shipped.

Bands and Gazette go dark with a second attribute beside the theme, `data-scheme="dark"`: Bands on a night Aurora, Gazette on banknote emerald. Like Overprint's, it is on only where you ask for it.

```html
<html lang="en" data-theme="bands" data-scheme="dark">
```

Grounds are per section, from `grounds.css`: `data-rt-ground="<name>"` gives a section its surface and the text, link, border and shadow colours that sit on it. Cards and fields on a ground carry `data-rt-ground-label` so they keep paper and navy. Overprint's grounds are listed in `DESIGN.md` 2.11, Bands' (Aurora and the rest) in 13.2:

```html
<section data-rt-ground="aurora">
  <div data-rt-ground-label>…</div>
</section>
```

### Next.js (App Router)

From the Next.js smoke app CI builds against the packed package (`scripts/smoke/next`). Import the CSS once in the root layout's stylesheet; with Tailwind, declare the layer order first:

```css
/* app/globals.css */
@layer theme, base, riso-tape, components, utilities;
@import "tailwindcss";
@import "@datacrusade1999/riso-tape/css/tokens.css";
@import "@datacrusade1999/riso-tape/css/page.css";
@import "@datacrusade1999/riso-tape/react/styles.css";
```

```tsx
// app/page.tsx: a Server Component, no directive needed
import { Grid, GridItem, Page, Section } from "@datacrusade1999/riso-tape/react";

export default function Home() {
  return (
    <Page as="main">
      <Section gap={false} aria-labelledby="h">
        <h1 id="h">Hello</h1>
        <Grid className="mt-4">
          <GridItem span={{ md: 12, lg: 6 }}>one</GridItem>
          <GridItem span={{ md: 12, lg: 6 }}>two</GridItem>
        </Grid>
      </Section>
    </Page>
  );
}
```

Server-safe components (layout, `StatusBadge`, `Chip`, `Panel`, `Title`, `Steps`, `Disclosure` and the like) render on the server; interactive ones (`Button`, `CallToAction`, `Link`, `Menu`, fields, `FilterChip`, `Heartbeat`, `LiveStatusBadge`, `LiveLog`) carry `"use client"` themselves, so a Server Component page can import them directly.

### Vite

From the Vite smoke app (`scripts/smoke/vite`): no Tailwind and no plugin, just the two stylesheets imported in the entry. A plain `<button>` outside the components looks exactly as it would without riso-tape; CI checks that no style leaks.

```tsx
// src/main.tsx
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import { Page, Section } from "@datacrusade1999/riso-tape/react";
```

### Upgrading and questions

Versions follow semver from the commit history; each [release](https://github.com/DataCrusade1999/riso-tape/releases) lists its changes, with a "Migration notes" section when something breaks ([docs/versioning.md](docs/versioning.md)). Questions, ideas and bug reports go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions).

### Browser support

riso-tape supports the last two major versions of Chrome, Edge, Firefox and Safari (macOS and iOS). Whatever those are, the CSS never goes below this floor:

| Browser | Floor | Set by |
|---|---|---|
| Chrome, Edge | 111 | `color-mix()` in `grounds.css`; the Tailwind v4 theme |
| Safari, iOS Safari | 16.4 | the Tailwind v4 theme (`@property`, `color-mix()`) |
| Firefox | 128 | the Tailwind v4 theme |

Features the built CSS relies on, all within the floor: custom properties, cascade layers (`@layer`, the React styles), `color-mix()`, `clamp()`, logical properties, `:focus-visible`, and the `prefers-reduced-motion`, `prefers-color-scheme` and `forced-colors` media queries. Newer features (`@starting-style`, anchor positioning, `@scope`, `light-dark()`, `text-wrap: balance` and the like) are not used until the floor covers them; the build fails if one appears in the token CSS or the React stylesheet (`scripts/browser-floor.mjs`). Older browsers are not tested and may render without colour mixing or layering. The playground's WebGL layer needs WebGL 2 and falls back to static SVG without it. Automated browser tests (Playwright on the built Storybook, in CI) run on Chromium only.

## What every theme gets

**Accessible by construction.** CI checks every text and ink pairing in the spec, in all six looks, for contrast on every change (`npm run check` locally), and fails if a colour drifts from the ratio the spec prints. WCAG 2.2 AA, reduced motion, keyboard use and forced colours are part of the spec, not an afterthought.

**One text face, many voices.** Bricolage Grotesque sets every sentence, label and button. Each page picks one display face by role (blackletter for identity, pixel type for readouts, melted type for error pages), each with a minimum size.

<a href="https://riso-tape.ashutosh-pandey.is-a.dev/docs/type/"><img src="docs/readme/type.png" alt="The Type guide: display faces such as Grenze Gotisch, Jacquard 24, Rubik Distressed, Shrikhand, Tilt Warp and Tilt Prism, most printed in blue over a misregistered pink ghost, each with what it is for and its least size" width="100%"></a>

**Alive, but cheap.** On desktop, one shared WebGL canvas renders the print look in a shader: Bayer dither, multiply overprint and misregistration, with no post-processing pass. Phones and touch devices never download it and get static SVG fallbacks.

<a href="https://riso-tape.ashutosh-pandey.is-a.dev/showcase/"><img src="docs/readme/showcase.png" alt="The 3D showcase: a dithered pink cassette, tilted, beside the words Print it in 3D, over two reels that turn with live numbers" width="100%"></a>

**Signed and verifiable.** Every [GitHub release](https://github.com/DataCrusade1999/riso-tape/releases) carries the tarball with a Sigstore build-provenance attestation, and every release from v0.1.1 on is immutable. Check the latest yourself:

```sh
gh release download -R DataCrusade1999/riso-tape -p "datacrusade1999-riso-tape-*.tgz" -O riso-tape.tgz --clobber
gh attestation verify riso-tape.tgz -R DataCrusade1999/riso-tape
```

## Roadmap

| | Status |
|---|---|
| Tokens: CSS variables, Tailwind v4 theme, typed module, contrast gate | Shipped |
| 3D showcase: a cassette, reels that follow a live dashboard, a Bands page with live numbers as piles of discs, and a Gazette results page, built from the public components | [Live](https://riso-tape.ashutosh-pandey.is-a.dev/showcase/) |
| React components (`@datacrusade1999/riso-tape/react`): button, fields, tool card, live chart, live log and more, on Radix primitives | Shipped: layout primitives, Button and Link, TextField and TextArea, StatusBadge, Chip, Heartbeat, LiveLog, Panel, CallToAction, Select, Checkbox, RadioGroup, Switch, Dialog, toasts, Tooltip, SegmentedNav, SegmentedControl, DataTable, LiveChart, data charts (ShareBar, CompareBar, DeltaBar, UnitGrid, SmallMultiples, TimeSeries, ShapeMap), Counter, CommandBar, Cassette, Tracklist, ToolCard, Title, Steps, Disclosure, Menu, EmptyState, Skeleton and more. Each has a Storybook docs page |
| Optional 3D building blocks (`@datacrusade1999/riso-tape/three`): a riso print material for any three.js geometry and a capability gate; your app builds its own objects and scenes | Shipped |
| Dark forms of all three themes: tokens, grounds and component styles | Shipped |
| Bands, the second theme: tokens, grounds and component styles | Shipped |
| Gazette, the third theme: chrome, shared data inks, data components and motion | Shipped |
| npm package, with releases staged for owner approval through trusted publishing | [Published](https://www.npmjs.com/package/@datacrusade1999/riso-tape) |

## Contributing

Questions, ideas and bug reports go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions); issues and pull requests are maintainer-only. Changes go through a PR into `dev` and must pass CI. New functionality must come with tests in `packages/core/test`; `npm run check` runs the build, the contrast gate and the tests. What counts as a breaking change, and how releases are versioned: [docs/versioning.md](docs/versioning.md). The whole path from idea to release, and the rules CI checks: [CONTRIBUTING.md](CONTRIBUTING.md). For security reports, see [SECURITY.md](SECURITY.md).

[MIT](LICENSE) © Ashutosh Pandey
