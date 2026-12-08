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

The tokens ship now: **553 of them**, from one [W3C Design Tokens](tokens/tokens.json) file, as CSS variables, a Tailwind v4 theme and a typed JavaScript module.

The package isn't on npm yet. Until it is, install the tarball from the [latest release](https://github.com/DataCrusade1999/riso-tape/releases/latest):

```sh
V=$(gh release view -R DataCrusade1999/riso-tape --json tagName -q .tagName | sed 's/^v//')
gh release download "v$V" -R DataCrusade1999/riso-tape -p "datacrusade1999-riso-tape-$V.tgz" -D vendor
npm install "./vendor/datacrusade1999-riso-tape-$V.tgz"
```

npm records this as a `file:` dependency, so commit `vendor/` along with `package.json`; otherwise `npm ci` fails on a fresh checkout.

```css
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

Every export is listed in the [package README](packages/core/README.md).

## What makes it different

**Two inks, overprinted.** Blue and fluorescent pink multiply where they overlap, like real riso ink. Pink is decoration only and never carries text.

**Accessible by construction.** CI checks all 50 text and ink pairings in the spec for contrast on every change (`npm run check` locally), and fails if a colour drifts from the ratio the spec prints. WCAG 2.2 AA, reduced motion, keyboard use and forced colours are part of the spec, not an afterthought.

**One text face, many voices.** Bricolage Grotesque sets every sentence, label and button. Each page picks one display face by role (blackletter for identity, pixel type for readouts, melted type for error pages), each with a minimum size.

<a href="https://ashutosh-pandey.is-a.dev/type/"><img src="docs/readme/type.png" alt="Type specimen: display faces such as Sixtyfour, Shrikhand, Tilt Warp, Tilt Prism, Danfo and Bungee Shade, each printed in blue over a misregistered pink ghost" width="100%"></a>

**Alive, but cheap.** On desktop, one shared WebGL canvas renders the riso look in a shader: Bayer dither, multiply overprint and misregistration, with no post-processing pass. Phones and touch devices never download it and get static SVG fallbacks.

<a href="https://ashutosh-pandey.is-a.dev/playground/"><img src="docs/readme/playground.png" alt="The playground: a dithered pink cassette beside a blackletter name, with tool cards in tape-label style" width="100%"></a>

**Signed and verifiable.** Releases are immutable and carry a Sigstore build-provenance attestation. Check the tarball you downloaded:

```sh
gh attestation verify "vendor/datacrusade1999-riso-tape-$V.tgz" -R DataCrusade1999/riso-tape
```

## Roadmap

| | Status |
|---|---|
| Tokens: CSS variables, Tailwind v4 theme, typed module, contrast gate | Shipped |
| Playground: 3D cassette hero, streaming dashboard, phone layout | [Live](https://ashutosh-pandey.is-a.dev/playground/) |
| React components (`@datacrusade1999/riso-tape/react`): button, fields, tool card, live chart, live log and more, on Radix primitives | Specified in [DESIGN.md](DESIGN.md), not built yet |
| 3D layer (`@datacrusade1999/riso-tape-3d`): React Three Fiber, lazy-loaded behind a capability check | Planned |
| npm publish | Next |

## Contributing

Questions, ideas and bug reports go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions); issues and pull requests are maintainer-only. Changes go through a PR into `dev` and must pass CI. New functionality must come with tests in `packages/core/test`; `npm run check` runs the build, the contrast gate and the tests. For security reports, see [SECURITY.md](SECURITY.md).

[MIT](LICENSE) © Ashutosh Pandey
