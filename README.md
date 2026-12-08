# riso-tape

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/DataCrusade1999/riso-tape/badge)](https://scorecard.dev/viewer/?uri=github.com/DataCrusade1999/riso-tape) [![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17777/badge)](https://www.bestpractices.dev/projects/17777)

A design system that looks like a two-colour risograph print on tape-label stock. Blue and fluorescent pink ink on cool paper, dither dots, hard offset shadows, slightly misregistered type, and live dashboards that stream and pulse.

Repo: `DataCrusade1999/riso-tape`. Planned npm packages, both built from this one repo: `@datacrusade1999/riso-tape` (tokens, CSS, React components) and `@datacrusade1999/riso-tape-3d` (optional three.js layer). It is open for anyone to use (MIT). Its first consumer is ashutosh-pandey.com (Next.js 16, React 19, Tailwind v4), but components stay generic: they take their data through props and know nothing about any one site (`DESIGN.md` 10.1).

Docs: <https://ashutosh-pandey.is-a.dev/>. Live showcase: <https://ashutosh-pandey.is-a.dev/playground/> (the playground, on fake data).

Questions and bug reports go to [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions); issues and pull requests are maintainer-only. Changes go through a PR into `dev` and must pass CI. New functionality must come with tests in `packages/core/test`; `npm run check` runs the build, the contrast gate and the tests.

Status: specification, plus the token build in `packages/core` (CSS variables, Tailwind `@theme`, a typed module and a contrast check; not published yet). No components are written and nothing is measured. Values are marked in `DESIGN.md` as drawn on a board, derived from one, or proposed. `DESIGN.md` is the system and `tokens/tokens.json` holds its 486 tokens in W3C Design Tokens format.

## What is in the spec

- Foundations: two inks and a text ink, light and dark (Night stock) themes, dither and misregistration tokens, type roles, spacing, shadows, motion, breakpoints.
- Type: Bricolage Grotesque for text and UI, display faces chosen by role (Grenze Gotisch for identity, Sixtyfour for readouts, and ten others with minimum sizes).
- Components: button, link, fields, select, check, radio, switch, chip, badge, tool card, tracklist row, J-card, cassette, toast, dialog, command bar, navigation, footer, table, live chart, live log, counter, heartbeat, page states, skeleton, progress bar, tooltip.
- Platform: desktop three.js (React Three Fiber) in the hero, loaders, cards and dashboards, with static fallbacks; a mobile-first tier with bottom bar, bottom sheets, 48px targets, reduced density and no WebGL.
- Accessibility: WCAG 2.2 AA, reduced motion, keyboard, forced colours.

## How a project will consume it

1. Tokens as CSS variables.

   ```css
   @import "@datacrusade1999/riso-tape/css/tokens.css";   /* :root and [data-theme="dark"] */
   ```

2. Tailwind v4, CSS first.

   ```css
   @import "tailwindcss";
   @import "@datacrusade1999/riso-tape/css/theme.css";    /* an @theme block generated from tokens.json */
   ```

3. React components on Radix primitives, imported or copied in the shadcn way.

   ```tsx
   import { Button, ToolCard, LiveChart } from "@datacrusade1999/riso-tape/react";
   ```

4. Optional 3D, a separate package so projects without three.js do not install it. It lazy-loads behind a capability gate and renders the 2D build everywhere else.

   ```tsx
   import { Cassette3D } from "@datacrusade1999/riso-tape-3d";
   ```

Build: Style Dictionary 5 reads `tokens/tokens.json` and emits the CSS variables, the Tailwind `@theme` file and a TypeScript token module. A contrast script checks every colour pair listed in `DESIGN.md` section 2.3. See `packages/core/README.md`.

## Layout

```
DESIGN.md             the system
README.md             this file
LICENSE               MIT
tokens/tokens.json    all tokens
packages/core/        token build: CSS, Tailwind theme, typed module, contrast check
playground/           React Three Fiber prototype (hero cassette, live DNS panel); standalone, not a workspace
docs/STATUS.md        decisions, plan and handoff notes
.github/workflows/    CI, automatic releases, OpenSSF Scorecard, PR gate
```

Planned: `packages/3d` as a second npm workspace.

Work happens on `dev`; `main` takes `dev` through a PR. Releases are automatic: each push to `main` cuts a semantic version from the Conventional Commit subjects under `packages/core` and `tokens`.

## Next steps

1. Answer the open questions at the end of `DESIGN.md`.
2. Draw boards for the proposed components (ghost and danger buttons, switch, select list, error toast) and for the dark theme.
3. ~~Add the token build and the contrast check.~~ Done in `packages/core`.
4. Build the components one by one, starting with button, field and the live log.
5. Build the 3D package after the 2D cassette ships.
