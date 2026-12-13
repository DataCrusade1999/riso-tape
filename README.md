<a href="https://ashutosh-pandey.is-a.dev/"><img src="docs/readme/hero.png" alt="riso-tape in its default Overprint theme: blue and fluorescent pink ink on cool paper, like a two-colour risograph" width="100%"></a>

<p align="center">
  <a href="https://ashutosh-pandey.is-a.dev/"><b>Docs</b></a> ·
  <a href="https://ashutosh-pandey.is-a.dev/playground/"><b>Live playground</b></a> ·
  <a href="https://ashutosh-pandey.is-a.dev/type/"><b>Type specimen</b></a> ·
  <a href="DESIGN.md"><b>The spec</b></a>
</p>

<p align="center">
  <a href="https://github.com/DataCrusade1999/riso-tape/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/DataCrusade1999/riso-tape?label=release"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/DataCrusade1999/riso-tape"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/DataCrusade1999/riso-tape"><img alt="OpenSSF Scorecard" src="https://api.scorecard.dev/projects/github.com/DataCrusade1999/riso-tape/badge"></a>
  <a href="https://www.bestpractices.dev/projects/17777"><img alt="OpenSSF Best Practices" src="https://www.bestpractices.dev/projects/17777/badge"></a>
</p>

Most design systems look like software. **riso-tape looks like print.** It is a design system built on printing: hard offset shadows instead of blur, dither dots, type a hair out of register, and a status that always shows a word and a shape, never colour alone. Then it moves: live charts stream, counters tick, and on desktop a cassette spins in 3D.

One foundation (type, layout, motion, accessibility, components) wears more than one theme.

## Three themes, one system

The picture shows Overprint and Bands; Gazette is not pictured yet.

<img src="docs/readme/themes.png" alt="The two themes side by side. Overprint: a blue wordmark with a pink ghost on cool dotted paper, with Live, Down and Stale chips, a blue button and a blue and pink bar chart. Bands: a navy wordmark with coral and teal shadows on a pink, peach and lilac Aurora ground, with a teal Live chip, a coral Failed chip, and an ultraviolet button wearing a gold Free sticker" width="100%">

<table>
<tr>
<td width="50%" valign="top">

### Overprint
**The default. Shipped.**

Two inks, blue and fluorescent pink, that multiply where they overlap like real riso ink, on cool paper. Pink is decoration only and never carries text. Quiet and printed: made for long reading, dashboards that stay calm under load, and anything that ends up on paper.

</td>
<td width="50%" valign="top">

### Bands
**The loud one. Designed, coming soon.**

Five colour bands (neon teal, gold, coral, magenta, Nile blue) on a glowing Aurora ground, paper panels on stacked hard shadows, stickers on calls to action and confetti for the big moments. Made for launches, onboarding and celebrations. The spec is in [`DESIGN.md` 13](DESIGN.md); the tokens and components are next ([#191](https://github.com/DataCrusade1999/riso-tape/issues/191)).

</td>
</tr>
</table>

### Gazette
**For dense data. Designed, not built yet.**

Carbon text and press-blue links on a lilac page, content on raised paper, and eight data inks with hatch and dot screens for sub-groups, shared by every theme so any page can show the same groups. Charts build once and tween when the data changes; maps and tables stay flat and framed. Made for results, tables, maps and research tools. The spec is in [`DESIGN.md` 14](DESIGN.md); the build is tracked in [#257](https://github.com/DataCrusade1999/riso-tape/issues/257).

Everything below ships today in Overprint.

## Use it today

The tokens ship now: **640 of them**, from one [W3C Design Tokens](tokens/tokens.json) file, as CSS variables, a Tailwind v4 theme and a typed JavaScript module. [docs/tokens.md](docs/tokens.md) says how they are named, tiered, added and deprecated.

```sh
npm install @datacrusade1999/riso-tape
```

```css
/* The faces, self-hosted: Bricolage Grotesque plus the page's one display face */
@import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
@import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";

/* CSS variables: Overprint in :root, Bands under [data-theme="bands"] */
@import "@datacrusade1999/riso-tape/css/tokens.css";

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
@import "@datacrusade1999/riso-tape/css/grounds.css"; /* optional */
@import "@datacrusade1999/riso-tape/react/styles.css";
```

Every component rule sits in a `riso-tape` cascade layer, so your own unlayered CSS always wins. With Tailwind v4, declare the layer order once, before any import, so the components override Preflight but your utility classes still override the components:

```css
@layer theme, base, riso-tape, components, utilities;
@import "tailwindcss";
@import "@datacrusade1999/riso-tape/css/tokens.css";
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

Layout components render on the server; interactive ones carry `"use client"`, so they work in Next.js Server Components without a wrapper. Each component's props, states and common mistakes are on its Storybook docs page.

Every export is listed in the [package README](packages/core/README.md).

### Themes and grounds

Overprint is the default; nothing to set. For Bands, put `data-theme="bands"` on `<html>` (or on any element, to theme just that part). The roles swap under it, so every component recolours, and the few Bands-only looks (the stacked panel shadow, the call to action, the band-fill loader) switch on with it:

```html
<html lang="en" data-theme="bands">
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

Server-safe components (layout, `StatusBadge`, `Chip`, `Panel` and the like) render on the server; interactive ones (`Button`, `CallToAction`, `Link`, fields, `FilterChip`, `Heartbeat`, `LiveStatusBadge`, `LiveLog`) carry `"use client"` themselves, so a Server Component page can import them directly.

### Vite

From the Vite smoke app (`scripts/smoke/vite`): no Tailwind and no plugin, just the two stylesheets imported in the entry. A plain `<button>` outside the components looks exactly as it would without riso-tape; CI checks that no style leaks.

```tsx
// src/main.tsx
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import { Page, Section } from "@datacrusade1999/riso-tape/react";
```

### Upgrading and questions

Versions follow semver from the commit history; each [release](https://github.com/DataCrusade1999/riso-tape/releases) lists its changes, with a "Migration notes" section when something breaks ([docs/versioning.md](docs/versioning.md)). Questions and ideas go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions), bugs to [Issues](https://github.com/DataCrusade1999/riso-tape/issues).

### Browser support

riso-tape supports the last two major versions of Chrome, Edge, Firefox and Safari (macOS and iOS). Whatever those are, the CSS never goes below this floor:

| Browser | Floor | Set by |
|---|---|---|
| Chrome, Edge | 111 | `color-mix()` in `grounds.css`; the Tailwind v4 theme |
| Safari, iOS Safari | 16.4 | the Tailwind v4 theme (`@property`, `color-mix()`) |
| Firefox | 128 | the Tailwind v4 theme |

Features the built CSS relies on, all within the floor: custom properties, cascade layers (`@layer`, the React styles), `color-mix()`, `clamp()`, logical properties, `:focus-visible`, and the `prefers-reduced-motion`, `prefers-color-scheme` and `forced-colors` media queries. Newer features (`@starting-style`, anchor positioning, `@scope`, `light-dark()`, `text-wrap: balance` and the like) are not used until the floor covers them; the build fails if one appears in the token CSS or the React stylesheet (`scripts/browser-floor.mjs`). Older browsers are not tested and may render without colour mixing or layering. The playground's WebGL layer needs WebGL 2 and falls back to static SVG without it. Automated browser tests (Playwright on the built Storybook, in CI) run on Chromium only.

## What every theme gets

**Accessible by construction.** CI checks all 50 text and ink pairings in the spec for contrast on every change (`npm run check` locally), and fails if a colour drifts from the ratio the spec prints. WCAG 2.2 AA, reduced motion, keyboard use and forced colours are part of the spec, not an afterthought.

**One text face, many voices.** Bricolage Grotesque sets every sentence, label and button. Each page picks one display face by role (blackletter for identity, pixel type for readouts, melted type for error pages), each with a minimum size.

<a href="https://ashutosh-pandey.is-a.dev/type/"><img src="docs/readme/type.png" alt="Type specimen: display faces such as Sixtyfour, Shrikhand, Tilt Warp, Tilt Prism, Danfo and Bungee Shade, each printed in blue over a misregistered pink ghost" width="100%"></a>

**Alive, but cheap.** On desktop, one shared WebGL canvas renders the print look in a shader: Bayer dither, multiply overprint and misregistration, with no post-processing pass. Phones and touch devices never download it and get static SVG fallbacks.

<a href="https://ashutosh-pandey.is-a.dev/playground/"><img src="docs/readme/playground.png" alt="The playground: a dithered pink cassette beside a blackletter name, with tool cards in tape-label style" width="100%"></a>

**Signed and verifiable.** Every [GitHub release](https://github.com/DataCrusade1999/riso-tape/releases) carries the tarball with a Sigstore build-provenance attestation, and every release from v0.1.1 on is immutable. Check the latest yourself:

```sh
gh release download -R DataCrusade1999/riso-tape -p "datacrusade1999-riso-tape-*.tgz" -O riso-tape.tgz --clobber
gh attestation verify riso-tape.tgz -R DataCrusade1999/riso-tape
```

## Roadmap

| | Status |
|---|---|
| Tokens: CSS variables, Tailwind v4 theme, typed module, contrast gate | Shipped |
| Playground: 3D cassette hero, streaming dashboard, phone layout | [Live](https://ashutosh-pandey.is-a.dev/playground/) |
| React components (`@datacrusade1999/riso-tape/react`): button, fields, tool card, live chart, live log and more, on Radix primitives | Built: layout primitives, Button and Link, TextField and TextArea, StatusBadge, Chip, Heartbeat and LiveLog, each with a Storybook docs page; the rest after 1.0 |
| Optional 3D building blocks (`@datacrusade1999/riso-tape/three`): a riso print material for any three.js geometry and a capability gate; your app builds its own objects and scenes | Built on `dev`; ships in the next release |
| Bands, the second theme: tokens, grounds and component styles | Designed on the canvas ([#191](https://github.com/DataCrusade1999/riso-tape/issues/191)) |
| Gazette, the third theme: chrome, shared data inks, data components and motion | Designed on the canvas ([#257](https://github.com/DataCrusade1999/riso-tape/issues/257)) |
| npm package, with releases staged for owner approval through trusted publishing | [Published](https://www.npmjs.com/package/@datacrusade1999/riso-tape) |

## Contributing

Questions, ideas and bug reports go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions); issues and pull requests are maintainer-only. Changes go through a PR into `dev` and must pass CI. New functionality must come with tests in `packages/core/test`; `npm run check` runs the build, the contrast gate and the tests. What counts as a breaking change, and how releases are versioned: [docs/versioning.md](docs/versioning.md). The whole path from idea to release, and the rules CI checks: [CONTRIBUTING.md](CONTRIBUTING.md). For security reports, see [SECURITY.md](SECURITY.md).

[MIT](LICENSE) © Ashutosh Pandey
