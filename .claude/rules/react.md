---
paths:
  - packages/core/src/react/**
  - packages/core/test/react/**
  - packages/core/tsdown.react.config.mjs
  - packages/core/scripts/build-react-css.mjs
  - packages/core/scripts/react-build-options.mjs
  - packages/core/scripts/check-css-vars.mjs
  - packages/core/scripts/check-react-dist.mjs
  - packages/core/scripts/browser-floor.mjs
  - packages/core/test/react-build.test.mjs
  - packages/core/test/check-css-vars.test.mjs
  - packages/core/test/check-react-dist.test.mjs
  - packages/core/tsconfig.react.json
  - packages/core/package.json
  - apps/storybook/**
  - docs/plans/react-components.md
---

# React components (`./react` export)

Commands live in the root `CLAUDE.md`. The plan, props and batch order are in `docs/plans/react-components.md`.

- **Belongs here only if another project could use it unchanged** (`DESIGN.md` 10.1): props in, no fetching, no product names or site copy. Site pages are built in the consuming app (`supreme-enigma`). Showcase examples on fake data are never published. *(Not checked: judge it before adding a component.)*
- **Build.** tsdown (`tsdown.react.config.mjs`, options in `scripts/react-build-options.mjs`). Components never import CSS, so they work in Server Components without a bundler plugin. `scripts/build-react-css.mjs` concatenates every `src/react/**/*.css` into `dist/react/styles.css` in a fixed order: `styles/layers.css`, `styles/base.css`, other `styles/`, `layout/`, then every other folder alphabetically.
- **Styling is plain CSS on `--rt-*` variables only.** No CSS-in-JS, no Tailwind in the components, no colour literals.
  - `scripts/check-css-vars.mjs` fails on a `var()` that is not a token, a grounds variable, the consumer input `--rt-display-font` or a private `--_x` declared in the same file or in `src/react/styles/`; on `var()` inside an `@media`/`@container` condition; and on query widths that are not a breakpoint, stack breakpoint or track minimum. *(Enforced: `check:css-vars`.)*
  - `scripts/check-react-dist.mjs` fails on colour literals (hex, `rgb()`, named colours) and on CSS above the browser floor: `ABOVE_FLOOR` in `scripts/browser-floor.mjs` (Chrome/Edge 111, Safari 16.4, Firefox 128; README "Browser support"). Using a newer feature means raising the floor in the README and that file together, as a decision. *(Enforced: `build:react`.)*
- **Radix is plumbing only** (behaviour and accessibility), never its styles.
- **Design rules apply to every component**: see `design.md` (pink never carries text, no green, red only for failures, a word and a shape on every status). Overprint is the default. For Bands (`DESIGN.md` 13), `[data-theme="bands"]` swaps the roles, so components recolour; the rules that differ (teal OK, coral failure) sit in each component's CSS under `:where([data-theme="bands"])`. Gazette (`DESIGN.md` 14) works the same way: `[data-theme="gazette"]` swaps the roles, and the rules that differ (no pink but the live dot and current-page marks, flat framed panels, carbon shadows, the danger triangle) sit under `:where([data-theme="gazette"])` in each component's CSS (#265). Write that prefix exactly so, with one space after it: `nearestTheme` in `scripts/build-react-css.mjs` turns it into "the nearest theme is this one", so a theme inside another keeps its own shapes (#337; checked by `playwright/theme-nesting.spec.ts`). A component that paints a fixed ink (`--rt-ink-*`, `--rt-paper-*`) needs a Gazette rule too, or `playwright/gazette.spec.ts` fails. The dark forms (`DESIGN.md` 2.2, 13.6, 14.10) are one table of inherited private values in `styles/base.css`, declared again wherever a theme starts, so any nesting works. A part reads a value from it (`var(--_well)`), or reads one that is `initial` in the light with its light look as the fallback (`var(--_danger-fill, var(--rt-color-state-danger))`). Never write a dark selector in a component's own CSS, a fixed ink that has to change, or a literal `multiply`. `test/dark-css.test.mjs` fails on a navy or deep ink with no theme of its own, and `playwright/dark.spec.ts` sweeps every story in all three dark forms.
- **Tests** (vitest project `react`, jsdom): component tests sit beside the source as `*.test.tsx`. Use the helpers in `test/react/`: `axe.ts` (`expectNoA11yViolations`; axe's colour-contrast rule is off, and the contrast gate checks only the token pairs in `contrast-pairs.json`, so a component that puts a new foreground on a new background needs that pair added to `DESIGN.md` 2.3 and the pairs file), `ssr.tsx` (`expectCleanHydration` for every component), `timers.ts` (fake timers wrapped in `act`), `media.ts` (`setMedia` for `matchMedia`, reduced motion).
- **Storybook** (`apps/storybook`) is the reference app: it loads the built `dist` CSS and the Bricolage, Grenze Gotisch and Sixtyfour faces from the package. Every component gets stories for each variant and state in the plan's acceptance list.
