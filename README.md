<a href="https://ashutosh-pandey.is-a.dev/"><img src="docs/readme/hero.png" alt="riso-tape: a design system that prints like a two-colour risograph, blue and fluorescent pink ink on cool paper" width="100%"></a>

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

Most design systems look like software. **riso-tape looks like print**: two inks on cool paper, dither dots instead of gradients, hard offset shadows instead of blur, and type that sits a hair out of register, like a risograph pulled one colour at a time. Then it moves: live charts stream, counters tick, and on desktop a cassette spins in 3D.

## Use it today

The tokens ship now: **553 of them**, from one [W3C Design Tokens](tokens/tokens.json) file, as CSS variables, a Tailwind v4 theme and a typed JavaScript module. [docs/tokens.md](docs/tokens.md) says how they are named, tiered, added and deprecated.

```sh
npm install @datacrusade1999/riso-tape
```

```css
/* The faces, self-hosted: Bricolage Grotesque plus the page's one display face */
@import "@datacrusade1999/riso-tape/css/fonts/bricolage-grotesque.css";
@import "@datacrusade1999/riso-tape/css/fonts/grenze-gotisch.css";

/* CSS variables: light in :root, dark under [data-theme="dark"] */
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

### Browser support

riso-tape supports the last two major versions of Chrome, Edge, Firefox and Safari (macOS and iOS). Whatever those are, the CSS never goes below this floor:

| Browser | Floor | Set by |
|---|---|---|
| Chrome, Edge | 111 | `color-mix()` in `grounds.css`; the Tailwind v4 theme |
| Safari, iOS Safari | 16.4 | the Tailwind v4 theme (`@property`, `color-mix()`) |
| Firefox | 128 | the Tailwind v4 theme |

Features the built CSS relies on, all within the floor: custom properties, cascade layers (`@layer`, the React styles), `color-mix()`, `clamp()`, logical properties, `:focus-visible`, and the `prefers-reduced-motion`, `prefers-color-scheme` and `forced-colors` media queries. Newer features (`@starting-style`, anchor positioning, `@scope`, `light-dark()`, `text-wrap: balance` and the like) are not used until the floor covers them; the build fails if one appears in the token CSS or the React stylesheet (`scripts/browser-floor.mjs`). Older browsers are not tested and may render without colour mixing or layering. The playground's WebGL layer needs WebGL 2 and falls back to static SVG without it. Automated browser tests (Playwright on the built Storybook, in CI) run on Chromium only.

## What makes it different

**Two inks, overprinted.** Blue and fluorescent pink multiply where they overlap, like real riso ink. Pink is decoration only and never carries text.

**A second, louder theme on the way.** Bands swaps the quiet print for five colour bands (neon teal, gold, coral, magenta, Nile blue) on a glowing Aurora ground, with stacked hard shadows, stickers on calls to action and confetti for the big moments. Overprint stays the default and suits long reading, dashboards and print; Bands suits launches, onboarding and celebrations. Bands is designed (`DESIGN.md` 13) but not yet in the tokens or components.

**Accessible by construction.** CI checks all 50 text and ink pairings in the spec for contrast on every change (`npm run check` locally), and fails if a colour drifts from the ratio the spec prints. WCAG 2.2 AA, reduced motion, keyboard use and forced colours are part of the spec, not an afterthought.

**One text face, many voices.** Bricolage Grotesque sets every sentence, label and button. Each page picks one display face by role (blackletter for identity, pixel type for readouts, melted type for error pages), each with a minimum size.

<a href="https://ashutosh-pandey.is-a.dev/type/"><img src="docs/readme/type.png" alt="Type specimen: display faces such as Sixtyfour, Shrikhand, Tilt Warp, Tilt Prism, Danfo and Bungee Shade, each printed in blue over a misregistered pink ghost" width="100%"></a>

**Alive, but cheap.** On desktop, one shared WebGL canvas renders the riso look in a shader: Bayer dither, multiply overprint and misregistration, with no post-processing pass. Phones and touch devices never download it and get static SVG fallbacks.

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
| npm package, with releases staged for owner approval through trusted publishing | [Published](https://www.npmjs.com/package/@datacrusade1999/riso-tape) |

## Contributing

Questions, ideas and bug reports go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions); issues and pull requests are maintainer-only. Changes go through a PR into `dev` and must pass CI. New functionality must come with tests in `packages/core/test`; `npm run check` runs the build, the contrast gate and the tests. What counts as a breaking change, and how releases are versioned: [docs/versioning.md](docs/versioning.md). For security reports, see [SECURITY.md](SECURITY.md).

[MIT](LICENSE) © Ashutosh Pandey
