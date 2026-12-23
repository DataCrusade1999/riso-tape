# riso-tape React component layer: plan

Scope: `@datacrusade1999/riso-tape/react`, source in `packages/core/src/react/`. Spec references are to `DESIGN.md` (section numbers). The token build it depends on has shipped (`dist/css/tokens.css`, `theme.css`, `grounds.css`, `tokens.js`; v0.2.0), and section 10 records what changed in this plan once it did. Items marked "verify" were not confirmed against live docs or a running build.

Mapping to `docs/STATUS.md`: STATUS item 5 ("batch 1": layout, Button, TextField and TextArea, StatusBadge, LiveLog) is this plan's batches 0 to 5, which also bring Link, Chip and Heartbeat because LiveLog and the dashboard need them. STATUS item 6 is batches 6 to 11.

## 0. Decisions at a glance

| Question | Decision | Reason |
|---|---|---|
| Radix import | Unified `radix-ui` package (`import { Dialog, Select, Toast, Tooltip, Slot, Label } from "radix-ui"`) | Context7 confirms the umbrella package re-exports every primitive as a namespace (v1.x, `export * as Dialog from '@radix-ui/react-dialog'`). One dependency, one version to track. ESM with `sideEffects: false` keeps unused primitives out of the consumer bundle. |
| CSS | One plain CSS file per component, prefixed classes `rt-*`, variants through `data-*` attributes, wrapped in cascade layers, concatenated at build into one `styles.css`. Media and container queries use literal px (CSS `var()` is not allowed inside a query condition), checked against `tokens.json` | No Tailwind needed in consumers, no runtime CSS-in-JS, no bundler plugin needed, stable class names consumers can override. CSS Modules rejected (section 1.3). |
| Build tool | `tsdown` in unbundled mode, ESM only, `"use client"` added per output chunk by the `banner` function from a set computed by scanning the source for the directive | Section 1.2. Per-chunk banner is confirmed in the tsdown source (it maps to Rolldown `postBanner`, run once per chunk). |
| Test | Vitest + jsdom + Testing Library + `user-event` + `axe-core` through a small local matcher | Section 5. |
| Reference app | Storybook (11 is current on 2026-12-09; `@storybook/react-vite`, `addon-a11y`, `addon-docs` only) in `apps/storybook`. This reverses the first draft of this plan, which chose a hand-built Vite docs app | `docs/STATUS.md` lists "Storybook is the reference app for components" as a decision already made. The draft's reason against it (the canvas only approximates viewport width) was wrong: the viewport addon resizes the preview iframe, so media and container queries respond for real. Section 6. |
| Package manager | npm workspaces (the repo root uses `workspaces` and `package-lock.json`; the first draft wrote `pnpm`) | Match the repo. Root `workspaces` must gain `apps/*`. |
| Compound components | Flat named exports (`DialogContent`, not `Dialog.Content`) for anything a Server Component might import | A dot-access on a client reference fails in an RSC tree. |
| Server/client boundary | A function exported from a `"use client"` file cannot be called from a Server Component, and a function prop cannot be passed from a Server Component into a client component | Helpers (`deriveStatus`, `focusFirstInvalid`, span lookup) live in files with no directive. Components that take render functions or callbacks as required props are client components and documented as such (section 4). |

## 1. Build, tooling, package.json

### 1.1 Constraints from the consumers

- Next.js 16 App Router: client components need `'use client'` at the top of the emitted file, and layout primitives should stay importable from Server Components.
- Tailwind v4 app and future projects: CSS must not depend on Tailwind. Tokens arrive as CSS variables from `dist/css/tokens.css`, all named `--rt-*` (for example `--rt-ink-navy`, `--rt-color-text-primary`, `--rt-layout-page-margin-desktop`). Tailwind users additionally import `dist/css/theme.css`; the React CSS never needs it. Sites that use section grounds also import `dist/css/grounds.css` (`data-rt-ground`, `DESIGN.md` 2.11); the React CSS must work with and without it (see Grounds in 1.3).
- The dark theme ships (2026-12-22, `DESIGN.md` 2.2). All colour comes from `var(--…)`; the inks it changes under the same shapes are private variables in `base.css`, declared again wherever a theme starts.

### 1.2 Tool choice: tsdown

Candidates: tsup, tsdown, Vite library mode.

- Vite library mode needs a separate plugin for `.d.ts` and for per-file output, and it strips module-level directives unless a plugin re-adds them. The playground already runs Vite 8 (Rolldown), so the engine is familiar, but library mode is the least natural fit for "many files, each with its own directive".
- tsup is esbuild based and in maintenance mode; its maintainers point to tsdown.
- tsdown (Rolldown based, tsup-compatible config, ships `tsdown-migrate`): Context7 docs confirm `unbundle: true` (module-per-file output via `preserveModules`), `dts` generation, `exports: true` to generate the exports map, `banner` per chunk (used for `'use client'`), and CSS imports emitted as a separate `.css` asset. It matches the Rolldown/Vite 8 toolchain already in the repo.

Config shape (`packages/core/tsdown.react.config.ts`, separate from the token build in `scripts/build.mjs`; tsdown is at 0.23.9 on 2026-12-09, pin it at install). The set of client files is not a directory regex (the first draft's regex named directories that do not exist and would have marked `derive-status.ts` as client). Source is the single source of truth: a file is a client component if its first statement is `"use client"`. The config scans `src/react` for that, and the banner function emits the directive for exactly those output chunks:

```ts
import { defineConfig } from "tsdown";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

function clientModules(dir = "src/react", out = new Set<string>()) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) clientModules(p, out);
    else if (/\.tsx?$/.test(e.name) && /^\s*["']use client["']/.test(readFileSync(p, "utf8")))
      out.add(p.replace(/\/g, "/").replace(/^src\/react\//, "").replace(/\.tsx?$/, ""));
  }
  return out;
}
const CLIENT = clientModules();

export default defineConfig({
  entry: ["src/react/**/*.{ts,tsx}", "!src/react/**/*.{test,stories}.*", "!src/react/test/**"],
  outDir: "dist/react",
  format: "esm",
  platform: "neutral",
  unbundle: true,            // one output chunk per source module, so each keeps its own directive
  dts: true,
  sourcemap: true,
  clean: true,
  external: ["react", "react/jsx-runtime", "react-dom", "radix-ui", "cmdk"],
  banner: ({ fileName }) => (CLIENT.has(fileName.replace(/\.[cm]?js$/, "")) ? '"use client";' : ""),
});
```

What the Context7 check of tsdown confirmed: `banner` accepts a function receiving `{ fileName }` and is invoked once per output chunk; it is wired to Rolldown `postBanner`, so it lands on the first line of the chunk. `unbundle: true` sets `preserveModules`. `publint` and `attw` are built-in options, so the separate `publint` and `attw` dev dependencies and script steps in the first draft are dropped. Still to confirm in batch 0 with a real build (not assumed): that `fileName` in unbundle mode is relative to `dist/react` and matches the source path as written above (adjust the `replace` if the output has a `src/react` prefix), that a source-level `"use client"` is not also emitted a second time (the check script asserts exactly one directive per client file), and that `dts: true` works in unbundle mode. The repo's playground pins `typescript ~7.0.2`; if tsdown's dts plugin needs the JS compiler API that the native compiler may not expose, pin a 5.x or 6.x `typescript` in `packages/core` only. Fallback for the whole build, if unbundle plus dts misbehaves: plain `tsc -p tsconfig.react.build.json` (`module: ESNext`, `moduleResolution: Bundler`, `jsx: react-jsx`, `rewriteRelativeImportExtensions: true`, `declaration: true`). `tsc` emits one file per module and keeps a source `"use client"` prologue as written, so the directive handling needs no bundler feature at all. It is the lowest-risk option and the plan would accept it without losing anything this package needs (no bundling, no path aliases, no CSS in JS).

Which files are client: anything that uses state, effects, refs to measure, event-handler logic, context, `radix-ui`, `cmdk`, or `asChild`/`Slot`. Server-safe (no directive, no hooks, no Radix, no required function props): `layout/*`, `internal/icons`, `internal/misreg`, `cassette`, `Chip` (static), `StatusBadge` without `announce`, `Skeleton`, `EmptyState`, `Tracklist`/`TracklistRow`/`ToolCard` (pure CSS; 3D hover objects belong to the consuming app), low-level `Table*`, `SiteHeader`, `Footer`, `SkipLink`, and the non-component helpers (`derive-status.ts`, `focus-first-invalid.ts`, span lookups). Note `StatusBadge`'s `announce` needs a hook: split it as `StatusBadge` (server-safe) and `LiveStatusBadge` (client, wraps it in `role="status"` with the throttle). Marking everything client would force the layout tree client-side for no reason.

Barrel caveat for Next: a Server Component that imports `{ Page }` from a barrel that also re-exports many `"use client"` modules makes the bundler register every client module the barrel reaches in the client manifest, even those never rendered. `sideEffects` and tree shaking do not fully prevent that for client references. Mitigation to test in batch 0 (not assumed): consumers add the package to `experimental.optimizePackageImports`, or, if the Next smoke build shows unused client chunks, add two extra export subpaths, `./react/layout` (server-safe set) and `./react` (everything). That is a package.json addition only; the file layout does not change.

### 1.3 CSS strategy

Decision: plain CSS, one file per component (`button/button.css`), no CSS Modules, no CSS-in-JS.

- Class names are fixed and prefixed (`rt-button`, `rt-field__input`). Consumers can target or extend them. CSS Modules hash names, so consumers cannot override without `:global` tricks, and the build then needs the hashed-name map inlined in JS or a module-aware bundler on the consumer side. Next handles CSS Modules from `node_modules` poorly in some setups (verify), plain global CSS is simpler and works in Next, Vite, Astro and plain HTML.
- Variants and states use attributes the components already set: `data-variant="primary"`, `data-size`, `data-state` (Radix writes `data-state="open|checked|…"`, which we style directly), `aria-busy`, `aria-disabled`, `aria-invalid`, `aria-current`, `aria-sort`. Styling off ARIA keeps style and semantics from drifting.
- Cascade layers (one named layer, `riso-tape`, as `docs/STATUS.md` item 4 records, with sublayers): `styles.css` starts with `@layer riso-tape.reset, riso-tape.base, riso-tape.components;` and every rule sits in one of those sublayers. Unlayered consumer CSS beats all of it with no specificity fight. Layer order is fixed by first appearance, which matters for Tailwind v4: it declares `@layer theme, base, components, utilities;` and puts Preflight in `base` and utilities in `utilities`. If the consumer imports Tailwind first and `styles.css` after, `riso-tape` is appended after `utilities` and would beat the consumer's own utility classes. The first draft said only "put riso before utilities", which is not enough. The consumer must declare the order once, before any import, in the global CSS: `@layer theme, base, riso-tape, components, utilities;` followed by `@import "tailwindcss";`, `@import "@datacrusade1999/riso-tape/css/tokens.css";`, `@import "@datacrusade1999/riso-tape/react/styles.css";`. With that order `riso-tape` sits after Preflight (so `.rt-*` rules override Preflight's `button`, `a`, `h1`, `ul`, `table` and `border: 0 solid` resets) and before `utilities` (so `className="mt-4"` on a component wins). Without Tailwind no declaration is needed. The README and the Storybook preview both show this exact block, and the Next smoke app in batch 0 uses it.
- Scoped reset, not global: `layers.css` must not contain `*, ::before, ::after { box-sizing }` or element resets, which would leak into consumer pages. Every component rule sets what it depends on for its own elements (`box-sizing`, `margin`, `padding`, `font`, `list-style`, `border-collapse`, `text-decoration`, `border-style`) so it renders the same under browser defaults (no Tailwind), under Preflight and under another reset. Shared bits go in `.rt-reset` selectors written as `:where(.rt-button, .rt-field, …)`. Acceptance: a Storybook story set renders the same under "no reset", "Tailwind Preflight" and "modern-normalize" decorators (screenshot compared by eye, plus computed-style assertions for border width, font and list style).
- Query conditions are literals. `var()` is invalid inside `@media` and `@container` conditions, so `@media (min-width: var(--rt-breakpoint-md))` and `@container (min-width: 2 * var(--rt-layout-track-min-card))` do not work (the first draft used the second form). Write `900px`, `600px`, `680px` (2 x the 340px card track) literally in the CSS, and have `check-css-vars` also verify every `min-width`/`max-width` literal inside a query is a breakpoint, a breakpoint minus 1px in a `max-width` condition (for example `899px`, so `max-width` and `min-width` queries at the same breakpoint do not overlap), a `layout.track-min` value or a documented multiple from `tokens.json`. Values used in declarations (`padding`, `gap`) still come from `var(--…)`.
- Theming: components consume the semantic role variables (`--rt-color-*`, which `tokens.css` defines in `:root` and again in `[data-theme="dark"]`: `surface-page|raised|sunk`, `text-primary|secondary|disabled`, `border-*`, `fill-*`, `shadow-*`, `state-*`, `focus-ring`, `overprint`) wherever a role exists, and raw ink variables (`--rt-ink-*`) only for ink-specific decoration (dither dots, ghosts, overprint). That is what lets `[data-theme="dark"]` work later with no component change; a component that reads `--rt-ink-navy` for a border would stay navy on the Night ground. Batch 0 lists the roles each batch-1 component needs against what `tokens.css` defines and adds any missing role to `tokens/tokens.json` first. Overprint blending reads `var(--rt-ground-blend, multiply)`, never a literal `multiply`: `grounds.css` sets `--rt-ground-blend` per ground (multiply on light grounds, screen on dark ones), and the fallback covers sites that do not import `grounds.css`. The dark theme will need the same variable in `tokens.css`'s `[data-theme="dark"]` block when it ships. Components never set `data-theme` or `color-scheme`; the consumer does, at the root.
- Grounds (`DESIGN.md` 2.11, shipped after the first draft). What the spec already fixes: a section with `data-rt-ground="<name>"` gets `--rt-ground-surface`, `-text`, `-link`, `-border`, `-shadow` and `-blend` (`multiply` on every ground except `overprint` and `custom-dark`, which use `screen`); cards, fields, chips and labels sitting on a ground carry `data-rt-ground-label`, which gives them a paper surface and resets every role to the paper set; plain links (`a` with no class) take the ground's link ink, and a classed link sets `color: var(--rt-ground-link)` itself; the contrast gate covers riso-tape's grounds, not a site's `custom-*` colour. What this plan proposes on top (open item 14, needs the owner's opinion, and a board if it changes how anything looks):
  - Components with no surface of their own (`Link`, `Measure` prose, `Tracklist` rows, `SiteHeader` and `Footer` links, `Heartbeat` and `Counter` text, `EmptyState` text) read `var(--rt-ground-text, var(--rt-color-text-primary))`, `var(--rt-ground-link, …)` and `var(--rt-ground-border, …)`, so they follow the ground and still work without `grounds.css`.
  - Components that paint a surface (`Button`, fields, `ToolCard`, `StatusBadge`, chips, `LiveLog`, `LiveChart`, `Table`) do not use `data-rt-ground-label` on their own root: `grounds.css` is unlayered, so its `[data-rt-ground-label] { background-color; color }` rule would beat every layered component rule and strip button and badge colours. Instead they set `background-color`, `color` and borders explicitly from `--rt-color-*` and `--rt-ink-*`, which grounds never change, so they keep their paper roles on any ground without the attribute. `data-rt-ground-label` stays a site tool for the site's own cards. Dialogs, toasts and tooltips are portalled out of the section and need nothing. Whether a surface component's offset shadow uses its own shadow or the ground's is not settled by the spec; decide it on a board.
  Storybook gets a ground toolbar (every value `grounds.css` defines, plus none). The Playwright axe pass with contrast on runs on every ground only for the ground-following components; the surface components are checked on paper and on one ground (`blue`) to prove the label reset works.
- Fonts: the package does not load faces in batch 1. Tokens give the families; the consumer self-hosts Bricolage Grotesque (variable `opsz`, `wdth`, `wght`) and the page's display face. STATUS item 6a has decided that core ships `css/fonts.css` (self-hosted woff2, `font-display: swap`, split per face); once it lands, the README points to it and Storybook loads it instead of Google Fonts. `next/font` cannot be called from a package, so until then the README states the `@font-face` the consumer needs.
- Delivery: components do not import CSS. A build step concatenates `src/react/**/*.css` in a fixed order (layers, base, layout, then components alphabetically) into `dist/react/styles.css`. Consumers write `import "@datacrusade1999/riso-tape/react/styles.css"` once (or `@import` it in Tailwind's global CSS, see the layer block above), after `tokens.css`. This keeps components usable from Server Components and does not depend on a bundler plugin. It does not avoid the `sideEffects` problem, contrary to the first draft: with `"sideEffects": false`, webpack-family production builds can drop a bare `import "pkg/styles.css"` as dead code. The package therefore sets `"sideEffects": ["**/*.css"]` (section 1.4). Cost: no per-component CSS tree-shaking. Budget (owner's decisions, 2026-12-10, #93, raised 2026-12-12, #236): gzip is the gate, under 20 KB, since that is what users download; the raw size is only a loose backstop, under 128 KB. Batch 1 uses about 5.2 KB gzipped, so the rest of the plan has room. The build strips source comments. `check-react-dist.mjs` and `size-report.mjs` enforce both.
- Source CSS uses only tokens: no raw hex, no raw ms, no raw px for values that exist as tokens. Batch 0 adds a lint script `check-css-vars` that extracts every `var(--x)` from `src/react/**/*.css` and fails unless `--x` is defined in `dist/css/tokens.css` or `dist/css/grounds.css`, is a private variable (prefixed `--_`) declared in the same file or in `src/react/styles/` (the base layer sets shared ones such as `--_gap`, `--_section-gap` and `--_target`), or is the one documented consumer input `--rt-display-font`. It is the guard against drift between the token build and the component CSS: a renamed token fails the build instead of silently falling back.
- Banned in the CSS lint: `filter: blur`, `box-shadow` with a non-zero blur radius (the third value), `linear-gradient`/`conic-gradient` except through the dither token (radial only), `cubic-bezier` with overshoot, `letter-spacing`, `text-transform: uppercase` (section 8). A 20-line script over the built CSS is enough.
- Motion: every animated rule has a sibling `@media (prefers-reduced-motion: reduce)` block, plus `[data-reduce-motion="true"]` on an ancestor for the "Pause live updates" setting (section 5). One shared mixin-free pattern: the base layer defines `--_dur-hover` etc. from the motion tokens and the reduce rules set them to `0ms` and set `animation: none` on loops. The CSS lint fails any file that contains `animation` or `transition` without both the media block and the `[data-reduce-motion="true"]` form (they cannot share one selector).
- Hover only inside `@media (hover: hover)`. Target size: `--_target` is the 44px token by default and the 48px token inside `@media (pointer: coarse), (max-width: 600px)`. Page margin and other layout values that follow width, not pointer, use the width query alone.
- Forced colours: a `@media (forced-colors: active)` block in each component restores `border-color: CanvasText` / `outline` so rings and selection are not lost; decoration (dither, overprint) is `forced-color-adjust: none` only where it is not the signal.

### 1.4 package.json changes in `packages/core`

Additions to the current file (2026-12-09): ESM (`type: module`), `files: ["dist"]`, exports `./css/tokens.css`, `./css/theme.css`, `./css/grounds.css`, `./tokens`, `./tokens.json`, dev dependencies `style-dictionary ^5.8`, `vitest ^5.1`, `tailwindcss`, `postcss`, `fast-check`, scripts `build` (`node scripts/build.mjs`), `contrast`, `test` (`vitest run`), `check` (build, contrast, test). The version field is stamped by `release.yml`; never edit it.

```jsonc
{
  "sideEffects": ["**/*.css"],               // JS is side-effect free; the CSS files are not, or a bare `import "pkg/react/styles.css"` can be dropped by webpack-family production builds
  "exports": {
    "./react": {
      "types": "./dist/react/index.d.ts",
      "default": "./dist/react/index.js"     // `default`, same shape as the existing ./tokens entry; an `import`-only condition breaks require(esm) and some test runners
    },
    "./react/styles.css": "./dist/react/styles.css"
  },
  "peerDependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "dependencies": {
    "radix-ui": "^1",                         // verify current minor at install
    "cmdk": "^1"                              // not looked up in this review: confirm its React 19 peer range and that it bundles its own @radix-ui/react-dialog
  },
  "devDependencies": {
    "tsdown": "<pin at install>",
    "@types/react": "^19", "@types/react-dom": "^19",
    "react": "^19", "react-dom": "^19",
    "jsdom": "<pin>",
    "@testing-library/react": "<pin>", "@testing-library/user-event": "<pin>", "@testing-library/jest-dom": "<pin>",
    "axe-core": "<pin>"
  },
  "scripts": {
    "build": "node scripts/build.mjs && npm run build:react",
    "build:react": "tsdown -c tsdown.react.config.ts && node scripts/build-react-css.mjs && node scripts/check-react-dist.mjs",
    "check:css-vars": "node scripts/check-css-vars.mjs",
    "test:react": "vitest run --project react",
    "check": "npm run build && npm run contrast && npm run check:css-vars && npm run test"
  }
}
```

- `build` and `check` take the React steps directly (the first draft added `build:all` and `check:all` because another agent was editing `build` at the time; that no longer applies). `check` is what CI's `core (build, contrast, test)` job and the release run, so React breakage blocks a promotion with no workflow change. `check:css-vars` reads `dist/css/tokens.css` and `grounds.css`, so it runs after `build`.
- Vitest: `vitest.config.mjs` already exists, includes only `test/**/*.test.{mjs,js}` and has a `globalSetup` that rebuilds `dist` first. Batch 0 turns it into Vitest `projects`: `tokens` (node, the current include and global setup) and `react` (jsdom, `src/react/**/*.test.{ts,tsx}`, `setupFiles: test/react/setup.ts`), so `npm test` runs both. Check the `projects` API against Vitest 5's docs at that point.
- Pin real versions at install time. The Radix umbrella, cmdk and tsdown versions need a fresh check. The first draft's `latest` placeholders are removed.
- `radix-ui` is a normal dependency, not a peer. Radix primitives use React context and portals per copy; a consumer that also installs `radix-ui` at a compatible range dedupes. State this in the README. Confirmed with Context7: `radix-ui` re-exports each primitive as a namespace (`import { Dialog, Toast, Slot, Label } from "radix-ui"`), and its entry names match this plan: `Dialog`, `AlertDialog`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `Toast`, `Tooltip`, `Toggle`, `ToggleGroup`, `Collapsible`, `Progress`, `Label`, `Slot`, `VisuallyHidden`. The alternative, individual `@radix-ui/react-*` packages, gives the same code with 13 dependencies instead of one; keep the umbrella. Cost to watch: dev-server compile time in the consumer, since the umbrella pulls every primitive's module graph until tree shaking in production. If that is slow in the Next smoke app, switch imports to the individual packages (mechanical).
- `react` is a peer; `react/jsx-runtime` is external. `react-dom` stays a peer for Radix only.
- Subpath exports for individual components are not added now (see the barrel caveat in 1.2 for the one possible exception).
- Types: tsdown `dts: true`, fallback `tsc` (1.2).
- `scripts/check-react-dist.mjs` (postbuild gate, runs in CI): (1) every chunk whose source file starts with `"use client"` starts with exactly one `"use client"` as its first statement, and no other chunk has one; (2) server-safe source files (`layout/`, `cassette/`, `internal/icons`, `internal/misreg`, and any file with no directive) import nothing from `radix-ui`, `cmdk`, or React hooks, so a file that gained a hook but lost its directive fails the build (the failure the directive set cannot detect on its own); (3) no `import` of `.css` in any JS file; (4) `styles.css` exists and is under the size cap; (5) no banned CSS pattern (1.3) and the motion pairing rule; (6) no `react-dom/server`, no top-level `window`/`document` access (regex over output, backed by the SSR test in section 5). `publint` and `attw` run through the tsdown options in 1.2, not here.
- `tsconfig.react.json`: `jsx: react-jsx`, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `lib: [ES2023, DOM, DOM.Iterable]`, `include: src/react`.
- Lint: `oxlint` (the playground already uses it) with the react-hooks and jsx-a11y rules enabled.
- Root `package.json`: `workspaces` becomes `["packages/*", "apps/*"]` so `apps/storybook` can depend on `@datacrusade1999/riso-tape` by workspace link. The root `playground/` is a separate package with its own lockfile and stays that way.

## 2. File layout

```
packages/core/
  src/react/
    index.ts                      barrel: named exports only, no directive, no default exports
    styles/
      layers.css                  @layer order and component-private variables only (--_ring, --_target). No global element resets
      base.css                    .rt-visually-hidden, .rt-dots (dither utility), .rt-ghost, forced-colors defaults
    internal/
      cx.ts
      use-media-query.ts          useSyncExternalStore; server snapshot is false
      use-coarse-pointer.ts       "(pointer: coarse)", used only where DOM must differ
      use-reduced-motion.ts       prefers-reduced-motion OR ancestor data-reduce-motion
      use-tick.ts                 live tick policy: 500 / 1000 phone / 5000 reduced / 30000 data saver; pauses on hidden tab
      use-visual-viewport.ts      height and keyboard-up detection (> 150px drop)
      use-live-announce.ts        throttled polite announcements, max one per 10 s
      compose-refs.ts
      icons/                      inline SVG, currentColor, aria-hidden: Check, Triangle, Square, ExternalLink, Chevron, Search, Close, Pause, Play, Copy, Bars
      misreg.tsx                  <Misreg> two-layer ghost text (aria-hidden ghost), exported for Tracklist and Cassette (server-safe)
    layout/                       Page, Section, Grid, GridItem, Measure, WrapList   (server-safe)
    button/                       button.tsx button.css button.test.tsx
    link/
    field/                        text-field.tsx text-area.tsx field-shell.tsx (label, helper, error block) focus-first-invalid.ts (no directive) field.css
    checkbox/  radio-group/  switch/  select/
    chip/                         chip.tsx (static), filter-chip.tsx (Toggle / ToggleGroup)
    status/                       status-badge.tsx (server-safe) live-status-badge.tsx (client, announce) heartbeat.tsx derive-status.ts (no directive)
    tool-card/  tracklist/
    toast/                        toast-provider.tsx toast-store.ts use-toast.ts
    dialog/                       dialog.tsx confirm-dialog.tsx sheet.css
    command-bar/                  command-bar.tsx use-command-hotkey.ts
    table/                        table.tsx data-table.tsx
    live/                         live-chart.tsx live-log.tsx counter.tsx
    feedback/                     skeleton.tsx (server-safe) skeleton-region.tsx progress-bar.tsx tooltip.tsx empty-state.tsx (server-safe) error-state.tsx offline-bar.tsx
    nav/                          site-header.tsx (server-safe) bottom-bar.tsx (client) footer.tsx (server-safe) skip-link.tsx (server-safe)
    cassette/                     cassette.tsx cassette.css    (2D SVG)
    (the harness lives outside src, in packages/core/test/react: setup.ts, media.ts, timers.ts, axe.ts, ssr.tsx; done in #82)
  scripts/                        build-react-css.mjs check-css-vars.mjs check-react-dist.mjs
  vitest.config.ts (projects: tokens, react)  tsdown.react.config.ts  tsconfig.react.json
apps/storybook/                  reference app: .storybook/main.ts preview.ts (section 6). Stories sit next to components as *.stories.tsx
```

Rules: a component folder holds `*.tsx`, one `*.css`, and its test. A component imports nothing from a sibling component folder except `internal/` and, where noted (LiveLog uses Chip and Button), the sibling's public file. No component reads `window` during render. Public props extend the native element's props (`ComponentPropsWithoutRef<'button'>`) so `className`, `style`, `data-*`, `aria-*` and refs (React 19: `ref` is a plain prop) pass through.

## 3. Components, batch 1

Conventions used below:

- Signatures are TypeScript sketches, not final.
- "Spec states" maps the D/H/F/A/X/L/E/M key from section 3 to implementation.
- Every component forwards `className` and rest props, and forwards `ref`.
- Phone means width 600px and below or `(pointer: coarse)` for targets (section 4: layout follows width, interaction follows pointer).
- Reduced motion rules apply as described in 1.3; only deviations are listed per component.

### 3.0 Shared building blocks

**`Misreg`** (internal, also exported): `<Misreg as="span" size="sm|md|lg|xl|shape|auto">{text}</Misreg>`. Renders the real text in a grid cell with an `aria-hidden` ghost copy in pink at the `--rt-misreg-*` offset, blue on top with `mix-blend-mode: var(--rt-ground-blend, multiply)`. No ghost below 40px text (prop `ghost` defaults by size; component refuses to render a ghost when `size` resolves under 40px). Static, so reduced motion changes nothing.

**`FieldShell`** (internal to TextField, TextArea, Checkbox, RadioGroup, Switch, Select): label (Radix `Label`), control slot, helper line, error block. Error block: `<div id={errId} class="rt-error">` with a glyph and the message; the control gets `aria-describedby="helperId errId"` and `aria-invalid`. Group controls render the shared error block under the group.

**Live data hook policy** (`useTick`): one interval per component instance, period from tier (desktop 500, phone 1000, reduced motion 5000, data saver 30000), cleared while the tab is hidden. LiveLog, LiveChart, Counter and Heartbeat read from it so there is one DOM update per tick.

### 3.1 Layout primitives (batch 1, build first)

All server-safe. Pure CSS; responsive behaviour is in media queries, not JS. Source: section 2.7 and 2.10.

```ts
type Span = 1|2|3|4|5|6|7|8|9|10|11|12 | "full"|"wide"|"main"|"side"|"rail"|"third"|"quarter";
type BP = "md"|"lg"|"xl"|"2xl"|"3xl"|"4xl";

interface PageProps extends ComponentPropsWithoutRef<"div"> {
  as?: "div" | "main" | "section";
  ceiling?: boolean;              // default true; false removes the 2200px content box
  bottomBar?: boolean;            // page has a BottomBar: adds 72px + 64px + safe-area bottom padding below 900px only (the bar does not exist from 900px)
}
interface SectionProps extends ComponentPropsWithoutRef<"section"> { gap?: boolean } // adds section gap above; heading via aria-labelledby is the caller's job
interface GridProps extends ComponentPropsWithoutRef<"div"> { as?: "div"|"ul"|"ol" }
interface GridItemProps extends ComponentPropsWithoutRef<"div"> {
  span?: Span | Partial<Record<BP, Span>>;   // below md the grid is one column and span is ignored
  start?: number;
  as?: "div"|"li"|"section"|"aside"|"article";
}   // no trackMin prop: see the GridItem note below
interface MeasureProps extends ComponentPropsWithoutRef<"div"> { max?: 60|64|68 }       // default 68ch
interface WrapListProps extends ComponentPropsWithoutRef<"ul"> {
  trackMin: keyof typeof trackMin | number;  // "counter"|"card"|"panel"|"tool"|"log"|"chart"|"table", or px
  gap?: "grid" | number;                      // default "grid": follows the breakpoint gap
}
```

- **Page**: `padding-inline: clamp(var(--rt-layout-page-margin-mobile), 3.5vw, var(--rt-layout-page-margin-desktop))` (the spec's `clamp(16px, 3.5vw, 64px)`; the tokens hold only the two ends, the 3.5vw slope is a literal), overridden to a flat 16px inside `@media (max-width: 600px)` (the spec's mobile column is 16px; the clamp alone would give 21px at 600px and 16px only below 457px, which contradicts section 2.7 and "phones keep the single-column rules unchanged"); inner `.rt-page__box { max-width: var(--rt-layout-ceiling); margin-inline: auto }`. The header and footer rules run full width, so `Page` does not draw them; `SiteHeader` and `Footer` use their own full-bleed wrapper with a content box using the same variables (exported CSS class `rt-content-box`). Bottom padding 72px, plus the bar height and `env(safe-area-inset-bottom)` inside `@media (max-width: 899px)` when `bottomBar` is set. This is a prop and a media query, not the `data-bottom-bar` attribute that `BottomBar` sets from an effect (3.21): an attribute set after hydration would shift the page. The attribute is used only for toast placement.
- **Section**: margin-top from a private `--_section-gap`, which the base layer sets per breakpoint from `--rt-layout-section-gap-mobile` (40), `-desktop` (56), `-wide` (64, from 1440) and `-ultra` (72, from 1680).
- **Grid**: one column below 900px; `grid-template-columns: repeat(12, minmax(0, 1fr))` from `md`, `gap` from the breakpoint token (16, 20, 24, 28, 32, 32). `GridItem` sets `grid-column: span N` through custom properties: `style={{"--_span-md": 12, "--_span-lg": 6, "--_span-xl": 7}}`, with CSS reading `grid-column: span var(--_span-lg, var(--_span-md, 12))` in each media block. No runtime JS, works in Server Components. Named spans map to numbers in a small lookup in the component, not CSS. Rule from 2.10 (a panel never narrower than its track minimum, otherwise it takes the full row) is met by composition, not by component logic: the page compositions in 2.10 already give per-breakpoint spans (for example the dashboard's chart and log are `span={{ md: 12, lg: 6, xl: 7 }}` and `{{ md: 12, lg: 6, xl: 5 }}`), and Storybook stories assert the rendered column widths against `layout.track-min`. The first draft proposed a `trackMin` prop on `GridItem` backed by a container query comparing a computed span width to a token. That cannot be written: `var()` is not allowed in a container condition, the column width is not a container size, and it was admitted unverified. It is removed from batch 1. If a real need appears, the supported tool is `WrapList` for equal items and literal-px `@container` rules on the grid for the few named compositions.
- **Measure**: `max-inline-size: 68ch` (60 to 68 allowed through `max`). It is a column, not a layout: the docs say prose is paired with a side column from `lg`. No enforcement in code.
- **WrapList**: `display: flex; flex-wrap: wrap; gap: var(--_gap)` (the base layer sets `--_gap` per breakpoint from `--rt-layout-grid-gap-md` to `-4xl`); each direct child is `flex: 1 1 var(--_track)`, `min-width: min(100%, var(--_track))`. `list-style: none; padding: 0`. Last row stretches by design. The named `trackMin` keys map to px in a small lookup in the component, set as the inline `--_track` custom property (a `var()` in a declaration is legal); a unit test compares the lookup to `layout.track-min` in `tokens.json`. A child that ends up spanning two or more tracks switches to its horizontal form: the `li` that wraps `ToolCard` and blog cards carries `container-type: inline-size` (a container query styles descendants, so the container is the `li`, the card inside is what changes) and a literal `@container (min-width: 680px)` (2 x the 340px card track; 2 x 400px for the tool track, 800px) for the horizontal layout, so no JS knows the span. The literals are checked against `tokens.json` by `check-css-vars`.
- States: n/a. A11y: lists keep `ul/li` semantics (`WrapList` renders `ul`; children should be `li`; `WrapListItem` is a convenience export). `Page as="main"` carries the single `main` landmark; document it. Mobile: single column, 16px margin, section gap 40. Reduced motion: none.
- Shipped (2026-12-10, #88): stories are in `apps/storybook/stories/layout.stories.tsx` (Home, ToolDashboard, BlogIndex, BlogPost, Resume, Forms, NamedSpans) and the checks in `apps/storybook/playwright/layout.spec.ts`; component stories live in `apps/storybook/stories/`, as `docs/components.md` requires, not beside the source.
- Acceptance: Storybook shows each page composition from 2.10 (one story per composition, layout `fullscreen`, opened bare in Playwright at each width) at 900, 1120, 1280, 1440, 1680, 1920 and 2328; phone width shows a 16px margin and one column; Playwright asserts column counts for the tools list (2, 2, 2, 3, 3, 4, 5) and the 60% fill rule on a fixture.

### 3.2 Button

```ts
interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: "primary" | "secondary" | "deep" | "ghost" | "danger" | "quiet-danger";   // default "secondary"; "primary" is the one main action per screen; "quiet-danger" for list rows (B10)
  ghostHover?: "border" | "fill" | "underline";   // ghost only; default "border" (dotted blue), the other two are the opt-in looks from B10
  loading?: boolean;
  loader?: "bar" | "steps" | "reels";   // default "bar" (the ink bar); "steps" and "reels" are the opt-in looks from B12
  loadingLabel?: string;       // in-progress verb, e.g. "Saving"; optional (dev warning when loading without it). A conditional required-when-loading type fights ComponentPropsWithoutRef and asChild, so it is dropped
  icon?: ReactNode;            // 20px glyph, decorative
  fullWidthOnPhone?: boolean;  // default false; lone action at the bottom
  asChild?: boolean;           // Radix Slot, for <a> or router links. Typed as incompatible with `loading` (loading needs to own the children)
  disabledReason?: string;     // when set with aria-disabled, rendered as a helper line via aria-describedby
}
```

- Radix: `Slot` from `radix-ui` when `asChild`.
- Spec states: D 4px offset shadow by variant (primary blue, secondary navy, deep navy, danger navy, ghost none). H (in `@media (hover: hover)`): translate(-2px,-2px), shadow 6px, 110ms; ghost gets a dotted blue border and no movement. F: 3px ring, offset 4px, instant. A: translate(4px,4px), no shadow, 80ms. X: paper fill, dashed dim border, dim text, no shadow, implemented as `aria-disabled="true"` (not the `disabled` attribute) so it stays focusable and can carry `disabledReason`; the click handler is swallowed when disabled, and `type="submit"` is prevented. L: `aria-busy="true"`, label swaps to `loadingLabel`, a 4px ink bar slides along the bottom edge (pink on primary, blue on secondary, navy on danger; 1100ms); `loader="steps"` and `loader="reels"` are the opt-in looks from board B12. Width is held without JS: the button's content is a one-cell CSS grid holding both the label and the loading label, the inactive one `visibility: hidden` (so it is out of the accessibility tree and takes no clicks but still sizes the cell). The button is therefore as wide as the longer of the two at rest and while loading, so nothing shifts. The first draft measured the button in a `useLayoutEffect`, which needs a client component, a layout effect that warns on the server in older React and a measure-then-clear dance; the grid needs none of it. The cost is that a long `loadingLabel` widens the resting button, so keep it short ("Saving"). E: not a button state (spec); no prop.
- A11y: native `button` default `type="button"` (prevents accidental submit; submit buttons set it explicitly). When loading, keep focus on the button. A name change on a focused button is not reliably announced, and `aria-busy` on a button has little screen reader support, so `Button` renders an always-present empty visually hidden `role="status"` element next to the button (outside it, since a button's children are presentational) and fills it with `loadingLabel` while loading. `asChild` + `aria-disabled` on an `<a>`: add `tabindex` handling and `onClick` preventDefault.
- Mobile: 48px target on coarse or phone; `fullWidthOnPhone` makes it `inline-size: 100%` at 600px and below. The sticky bar for forms is a layout concern left to the consumer (`FormActions` is not in batch 1).
- Reduced motion: transitions `0ms`; the loading bar, squares or reel show one still frame. Offsets stay.
- Danger: spec says always inside a confirm; `ConfirmDialog` is the documented host and docs warn. No code enforcement.

### 3.3 Link

```ts
interface LinkProps extends ComponentPropsWithoutRef<"a"> {
  external?: boolean;     // adds 16px glyph, rel="noopener noreferrer", target not forced; screen reader text "(opens in a new tab)" only if target="_blank"
  nav?: boolean;          // 6px underline offset, nav sizing
  asChild?: boolean;      // wrap Next <Link>
}
```

- Radix: none (`Slot` for `asChild`; spec lists none, using Slot is plumbing only). `Link` is a client component because of `asChild`; a server-safe `linkComponent` form is not needed in batch 2.
- States: D deep blue, 3px underline at 4px offset. H navy ink, pink underline (in hover media). F ring. A as H. No visited colour (`a:visited` explicitly set equal). There is no disabled state; the type has no `disabled` prop. Current nav item: `aria-current="page"` styles weight 800, navy, 5px pink underline (the style belongs to `SiteHeader` links but is keyed to the attribute, so `Link` supports it generally).
- A11y: external glyph is `aria-hidden`; the visible text is the accessible name. Targets 44/48px height for standalone links via padding block; inline links inside prose are exempt (WCAG inline exception), documented through a `prose` modifier (`data-inline`) that drops the min height.
- Mobile: 48px for standalone. Reduced motion: none beyond transition removal.
- Never append arrow characters; the glyph is an SVG.

### 3.4 TextField and TextArea

```ts
interface FieldCommon {
  label: ReactNode;             // required, visible, above the field, never floating
  helper?: ReactNode;
  error?: ReactNode;            // presence sets aria-invalid and renders the error block
  loading?: boolean;            // 16px dither square at the right, aria-busy
  hideLabel?: false;            // visually hiding labels is not offered
}
interface TextFieldProps extends FieldCommon, Omit<ComponentPropsWithoutRef<"input">, "size"> {}
interface TextAreaProps extends FieldCommon, ComponentPropsWithoutRef<"textarea"> { autoGrow?: boolean }
```

- Radix: `Label`. The control is the native element.
- States: D 2px navy border, paper fill, 18px text, 44px (48 coarse). H none. F 3px ring offset 2px plus `4px 4px` blue shadow. X dashed dim; `readOnly` keeps solid border (CSS keys on `:disabled` and `:read-only`). L as above. E 3px border, `aria-invalid="true"`, the error block (6px pink left bar, sunk fill, 18px glyph, 16px navy text) linked by `aria-describedby`. M: n/a. Placeholder is dim, never a label substitute (docs and a dev warning if `placeholder` is set without `label`, which the required prop already prevents).
- Error timing (spec: on blur or submit, never first keystroke): the component is controlled by the caller's `error`; it does not validate. The first draft also shipped a `useFieldValidation(validate)` hook; that is cut from batch 3 (it is a form-library concern with one caller, and the docs show the six-line pattern: store `touched`, compute the error in render, show it after blur or submit). Kept: `focusFirstInvalid(formEl)` (`form.querySelector('[aria-invalid="true"]')?.focus()`), a no-directive helper so a Server Action form wrapper can import it.
- Phone: `inputMode`, `autoComplete`, `enterKeyHint` are passed through; `scroll-margin-bottom: calc(var(--rt-layout-bottom-bar) + 16px)` in CSS. Font size 18px prevents iOS zoom (16px minimum).
- A11y: `useId` ids for label `htmlFor`, helper and error; `aria-describedby` merges helper and error ids with any caller-provided value. Error text states what to do (copy rule is in the docs). Required marker: `required` adds the word "required" in the label, not an asterisk glyph alone.
- Reduced motion: shadow appears instantly.

### 3.5 Checkbox, RadioGroup, Switch

```ts
interface CheckboxProps extends Omit<ComponentPropsWithoutRef<typeof RadixCheckbox.Root>, "children"> {
  label: ReactNode; helper?: ReactNode; error?: ReactNode;
}
interface RadioGroupProps extends ComponentPropsWithoutRef<typeof RadixRadioGroup.Root> {
  legend: ReactNode; helper?: ReactNode; error?: ReactNode;
  options: { value: string; label: ReactNode; helper?: ReactNode; disabled?: boolean }[];
}
interface SwitchProps extends Omit<ComponentPropsWithoutRef<typeof RadixSwitch.Root>, "children" | "onCheckedChange"> {
  label: ReactNode; helper?: ReactNode;
  onCheckedChange?: (next: boolean) => void | Promise<void>;   // async: the thumb flips only after success
  onError?: (err: unknown) => void;                             // called when onCheckedChange rejects; the caller shows an error toast
  onText?: string; offText?: string;                            // default "On" and "Off", visible beside the track
  look?: "square" | "word" | "glyph";                          // board B23: square (C, default), word in the track (A), glyph in the knob (B)
}
```

- Radix: `Checkbox`, `RadioGroup`, `Switch`, `Label`. Our code must not strip Radix attributes: tests assert `role`, `aria-checked`, `data-state`, `aria-required`.
- Checkbox: 24px square, radius 4px, navy when on with a check glyph; sits in a 44/48px row with a clickable label. Indeterminate supported (`checked="indeterminate"`, a bar glyph). RadioGroup: 24px circle, 12px dot, uses `fieldset`-like semantics through `role="radiogroup"` with `aria-labelledby` on the legend; arrow keys by Radix. Switch (board B23, Picked 2026-12-12; `DESIGN.md` 3.5 and 13.4): look C by default, a 56 by 28 square track with a 20px square knob and the word beside it (Bands: the gold sticker knob on a 68 by 34 track); looks A (word in the track) and B (glyph in the knob) are opt-ins through `look`; for settings that apply immediately.
- States: D, H (hover media), F ring on the 24px box (target itself is the row; ring drawn on the box plus row outline offset), A, X dashed dim border, E 3px border plus group error block, L (switch only): 12px dither in the thumb, `aria-busy`, the control keeps its previous checked state until the promise resolves, rejection leaves it unchanged and calls `onError?.(err)` (the caller shows an error toast). Transitions 140ms, thumb snap 80ms.
- Mobile: rows 48px with 12px gap. Reduced motion: instant snap, no thumb travel animation.
- A11y: `Label` wraps the row so the whole row clicks. Switch exposes `role="switch"`; the visible On/Off text is `aria-hidden` (state is already announced) to avoid double speech.

### 3.6 Select

```ts
interface SelectProps {
  label: ReactNode; helper?: ReactNode; error?: ReactNode;
  options: { value: string; label: ReactNode; disabled?: boolean; group?: string }[];
  value?: string; defaultValue?: string; onValueChange?: (v: string) => void;
  name?: string; required?: boolean; disabled?: boolean; placeholder?: string;
  native?: "auto" | boolean;                 // default "auto": native on (pointer: coarse) or width <= 600px
  activeLook?: "row" | "tint";               // board B23: B (default) or A
  disabledText?: string;                     // beside a disabled row, default "Not available"
}
```

- Radix: `Select` on desktop (includes its hidden native select so `name` and form submission work). Native `<select>` on phone per spec 3.5 and open decision 14.
- Switching: `useMediaQuery("(pointer: coarse), (max-width: 600px)")` through `useSyncExternalStore` whose server snapshot is `false`. The server and first client render use the Radix version, so hydration matches; on phones the tree swaps to native right after hydrate. Both variants share the same `FieldShell` and a fixed outer height so nothing shifts. A phone user sees one frame of the desktop trigger at most; if this proves visible, render the native `<select>` visually in the trigger's place on the server too (it is a valid fallback for everyone, and Radix upgrades on fine pointers). Decision for the first build: Radix first, measure, then change only if the flip is noticeable.
- Desktop look (board B23, Picked 2026-12-12; `DESIGN.md` 3.5 and 13.4): trigger like the input plus a chevron; list is paper, 2px navy, `4px 4px` blue shadow, rows 40px; the active row fills navy with paper text (look B, Bands ultraviolet) by default, and `activeLook="tint"` gives look A (the selected-row tint and a 6px bar). Disabled rows are struck through with "Not available" (`disabledText`). Radix `position="popper"` with collision handling; `data-state` on content for enter (180ms) and exit (120ms).
- States: D/H/F/A/X/E as TextField. L: dither square in the trigger. M: `placeholder` shown dim; an options-empty state shows a disabled item "No options".
- A11y: Radix handles combobox/listbox roles, typeahead, Home/End. Native variant gets `aria-invalid`, `aria-describedby` through `FieldShell`. `Select.ItemText` carries the plain label text so the hidden native select has readable option text.
- Test caveat: Radix Select in jsdom needs `Element.prototype.scrollIntoView`, `hasPointerCapture`, `releasePointerCapture` stubs (in `test/setup.ts`).

### 3.7 Chip / Tag (static and filter)

```ts
interface ChipProps extends ComponentPropsWithoutRef<"span"> {
  tone?: "public" | "outline" | "down";      // navy fill | 2px deep outline | red fill, navy text, navy square glyph
  icon?: ReactNode;
}
interface FilterChipProps extends Omit<ComponentPropsWithoutRef<typeof RadixToggle.Root>, "children"> {
  children: ReactNode;                        // label; 12px check glyph when on
}
interface FilterChipGroupProps extends ComponentPropsWithoutRef<typeof RadixToggleGroup.Root> {}
```

- Radix: none for static `Chip` (not focusable, no role); `Toggle` / `ToggleGroup` for filter chips.
- 14px 700, radius 6px, padding 3px 10px; the 28px visual gets a 44/48px target on filter chips via padding or a `::before` hit area (not the static chip).
- States: filter chip D outlined, H hover-media, F ring, A press, on = navy fill + check (`aria-pressed` from Radix), X dashed dim. Down tone always includes the square glyph and the word.
- A11y: filter chips are buttons with `aria-pressed`; groups use `role="group"` and a label. Static chips in a list are inline text; status words are in the text node.
- Mobile: filter chips get the 48px target. Reduced motion: transition removal only.

### 3.8 StatusBadge

```ts
type Status = "live" | "paused" | "down" | "stale" | "cached";
interface StatusBadgeProps extends ComponentPropsWithoutRef<"span"> {
  status: Status;
  label?: string;                // default words: "Live", "Paused", "Down", "Stale", "Cached"; Stale accepts a suffix: "Stale, 3 min"
  size?: "badge" | "chip";       // badge 18px 800 (status); chip 14px 700 (tags) per the section 12 conflict ruling
}
// Client wrapper for badges that change live: same props plus the two below.
interface LiveStatusBadgeProps extends StatusBadgeProps {
  announce?: boolean;            // wraps in role="status"; use only where the status changes live
  heartbeat?: boolean;           // Live only: renders the Heartbeat dot instead of the static pink dot
}
```

- Radix: none. Spec 3.1 says `role="status"` only where it changes.
- Looks (section 3.6): Live navy fill, paper text, pink dot with navy border; Paused 2px deep outline with two 4px bars; Down red fill, navy text (5.27:1), navy square; Stale 2px dotted navy outline, sunk fill, hollow circle with one hand; Cached (agreed on board B11, 2026-12-09): 2px dashed deep border, paper fill, deep text, stacked-discs glyph.
- Every status has a word and a distinct glyph or border style, so tests assert the text and the glyph test id for each variant.
- Announcing: `StatusBadge` is static and server-safe. `LiveStatusBadge` (client) adds `announce` and `heartbeat`; with `announce`, content changes at most once per report interval and announcements go through `use-live-announce` (one per 10 s, polite).
- States: D only; no hover, focus or press (not interactive). L: not applicable; a skeleton block is used by the parent. Reduced motion: no pulse; the Live dot fills solid.
- Colour is not the only cue: a test renders each status in grayscale-agnostic fashion by asserting word and glyph presence, and Playwright checks the forced-colours rendering.

### 3.9 ToolCard

```ts
interface ToolCardProps extends ComponentPropsWithoutRef<"a"> {
  title: string;
  description: ReactNode;
  status?: Status | "locked" | "error";         // locked renders a "Sign in" tag and still links to sign-in
  href: string;
  loading?: boolean;                            // skeleton dither
  header?: ReactNode;                           // optional art slot inside the 84px dither header
  linkComponent?: ElementType;                  // e.g. next/link; default "a". No asChild: ToolCard is server-safe
}
```

- Radix: none. The whole card is one `<a>`; the title is the accessible name. Status tag is inside the link, text-only, so the link name is "Title, Live"-style by DOM text order (verify the reading reads naturally; if verbose, put the tag text in `aria-describedby` rather than the name).
- Look: dither header 84px (64 on phone): pink 2px dots over blue 1.4px dots on an 8px grid with the second ink offset 4px, 2px navy bottom border; body padding 16px; title 24px 800; description 16px; D `4px` navy shadow, H lift, A press. A locked tool is still a link (to sign-in) with a "Sign in" chip; no dead cards, no disabled state exists.
- E: the tag turns to Down (red, navy square). L: skeleton dither at final box size.
- Container query: when the card spans two or more tracks (a literal `@container (min-width: 680px)`, 2 x the 340px card track, on the wrapping `li`) it switches to the horizontal form, image beside text (spec 2.10).
- Mobile: header 64px, 48px minimum, press only. 3D hover objects belong to the consuming app (built with `./three` if it likes); the card exposes a `data-tool` attribute so the app's 3D layer can attach from its own client code, no 3D code in the component.
- Reduced motion: lift transitions become instant.

### 3.10 Tracklist and TracklistRow

```ts
interface TracklistProps extends ComponentPropsWithoutRef<"ul"> { ordered?: boolean }   // ordered shows the index column; off by default and for the home list
interface TracklistRowProps extends ComponentPropsWithoutRef<"a"> {
  name: string;                        // in the page's display face
  description: ReactNode;              // one line, 17px
  status?: Status | "locked";
  index?: number;                      // only honoured when the parent list is `ordered`
  fullWidth?: boolean;                 // true uses clamp(46px, 7vw, 92px) (B2), otherwise the cell size clamp(40px, 10cqi, 64px)
  linkComponent?: ElementType;         // default "a"; no asChild, the row is server-safe
}
```

- Radix: none. The list is `ul`, each row is `li` containing one link.
- Name size sizes to its cell: `container-type: inline-size` on the row, `font-size: clamp(40px, 10cqi, 64px)` for rows in a cell (the `DESIGN.md` cell size; no token holds 40 and 64 yet, so batch 11 adds them to `tokens.json`) and `clamp(var(--rt-component-tracklist-name-size-min), 7vw, var(--rt-component-tracklist-name-size-max))` (46 to 92px) for `fullWidth` rows. The display face is `var(--rt-display-font, var(--rt-font-family-text))`, where `--rt-display-font` is the one documented consumer input (the page sets it to one of the `--rt-font-family-*` faces; `check-css-vars` allows it by name); the component does not pick a face. Real text in the DOM, ghost is not used here (spec 3.7 does not draw one; `Misreg` optional via `misreg` prop only if a page opts in; defaults off).
- Behaviour: D invisible pink multiply bar behind; H fades the bar to 0.45 and shifts it (-4px, 3px), the name moves 4px right, 110ms; A bar 0.6. In a row the "Sign in" tag uses navy border and navy text (deep text on the bar fails contrast per 2.3).
- Phone: name `clamp(32px, 9vw, 46px)`, min height 64px, the tag drops under the description at 600px and below, press styles only.
- A11y: one link per row; the status tag text is part of the link text. Focus ring inside the row bounds (no clipped ring: the bar uses `overflow: visible`).
- Reduced motion: no name shift; bar opacity changes instantly.

### 3.11 Toast

```ts
interface ToastProviderProps { children: ReactNode; max?: 3; }          // wraps Radix Toast.Provider + Viewport, swipeDirection by tier
interface ToastApi {
  working(opts: { title: string; id?: string }): string;                              // returns id, no auto-dismiss
  done(id: string, opts: { title: string; undo?: { label?: string; run: () => void | Promise<void> } }): void;  // in-place transition
  show(opts: { kind: "done" | "error"; title: string; description?: string; retry?: () => void; undo?: UndoOpts; id?: string }): string;       // UndoOpts adds onError?(error); a failed undo shows an error toast with Retry (#299)
  dismiss(id: string): void;
}
function useToast(): ToastApi;
```

- Radix: `Toast` (Provider, Viewport, Root, Title, Description, Action, Close). Open decision 16 says use Radix Toast directly, no wrapper; here "directly" means the visual and behaviour layer is Radix, with a small external store (`useSyncExternalStore`) so toasts can be created imperatively from event handlers and non-React code. This is the minimal glue; there is no abstraction beyond it.
- Kinds: Working (paper, 2px navy, blue shadow, "Working" and a 12px dither bar, `role="status"` semantics through Radix `type="background"`, no auto-dismiss, `duration: Infinity`). Done (navy fill, paper text, pink `4px 4px` shadow, 5s since board B22; pauses on hover, focus and window blur. From recall of the Radix source, not confirmed in this review, the viewport already pauses on pointer, focus and window blur, so no extra listener is planned; the fake-timer test with a dispatched window `blur` decides it, and a `window` blur and focus listener that calls the Radix pause and resume is the stated fallback). Undo (8s; runs `undo.run`, then shows an "Undone" done toast for 3s). Error (red fill, navy text, 2px navy border, navy shadow, Retry action; `type="foreground"`, never auto-dismisses). Correction to the first draft: Radix does not put `role="alert"` on foreground toasts. Its source renders every toast with `role="status"` and sets the announce region to `aria-live="assertive"` for foreground and `"polite"` for background, deliberately avoiding `role="alert"` to prevent screen reader stuttering. That is the same user-visible behaviour as the spec's `role="alert"`; do not override it, and note the wording difference in the spec when the component ships.
- Working to Done in place under one id: the store keeps one entry per id and flips `kind`. The component animates bar collapse 80ms then surface change 140ms (CSS keyed on `data-kind` via a short two-step: set `data-phase="collapsing"` for 80ms, then change kind). Announce once: Radix re-announces when content changes only if the toast re-mounts; therefore the provider also renders one visually hidden `<div role="status" aria-live="polite">` that receives "Done. Loop saved." exactly once, (assertive when the working toast resolves to an error, since the Root's `type` is fixed at mount as `background`). Radix announces a toast only once, from a short-lived announce element rendered when the toast mounts, so a kind flip on a mounted Root does not repeat the announcement. Changing `duration` on the mounted Root is expected to restart its timer (Working stays, Done 5000; Radix skips `Infinity` without clearing a running timer, so the built Toast uses the longest setTimeout delay for "stays"); this is from recall of the Radix source, so the fake-timer test asserts it, and remounting the Root under a new `key` is the fallback. Verify this combination with a screen reader pass before calling the component done; it is the highest risk item in the toast.
- Never stack both: the store enforces one entry per id; creating `done` with a working id replaces it.
- Placement (board B22 moved it, 2026-12-12): top right, 24px inset, 400px, newest on top, max 3 stacked (oldest dismissed on overflow; error toasts are not auto-evicted, so overflow evicts the oldest non-error, and the stack passes three when only errors are left: owner, 2026-12-22, #250). `F8` hotkey is the Radix viewport default; label "Notifications (F8)". Swipe right to dismiss on desktop. Phone: bottom, full width minus 16px each side, above the bottom bar (`bottom: calc(var(--rt-layout-bottom-bar) + 24px + env(safe-area-inset-bottom))` when the bar exists, driven by a `data-bottom-bar` attribute on `<body>` set by `BottomBar`), swipe down. Every gesture has a visible Close button.
- Reduced motion: no slide, appear and disappear instantly; working bar is a static dither.
- z-index 60 from the token. Hover effects in hover media only.

### 3.12 Dialog and ConfirmDialog

```ts
// flat exports, usable as <Dialog><DialogTrigger/>…</Dialog>
Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose

interface DialogContentProps extends ComponentPropsWithoutRef<typeof RadixDialog.Content> {
  size?: "default" | "form";                 // 480px or 640px
  title: ReactNode; description?: ReactNode; // title always rendered, may be visually hidden is NOT allowed (spec has visible title)
  footer?: ReactNode;
}

interface ConfirmDialogProps {
  open?: boolean; onOpenChange?: (o: boolean) => void; trigger?: ReactNode;
  title: string;                      // "Delete 3 loops?": action and object
  consequence: ReactNode;             // body: consequence and whether it can be undone
  confirmLabel: string;               // the verb: "Delete 3 loops", never OK or Yes
  cancelLabel?: string;               // default "Cancel"
  onConfirm: () => void | Promise<void>;
  danger?: boolean;                   // Danger button when true
  typedConfirm?: { value: string; lost?: ReactNode };   // "Type **loop-prod** to confirm"
}
```

- Radix: `Dialog` for forms and information, `AlertDialog` for `ConfirmDialog`.
- Panel: paper, 2px navy, `8px 8px` blue, padding 24px, title 26px 800. Overlay: navy at 60% with a 6px dither layer. Enter 180ms (scale 0.98 to 1 plus fade), exit 120ms. Focus trapped by Radix and returned to the trigger, or, opened with `open` and no trigger, to what had it before (`internal/use-return-focus.ts`, #424). z 40 scrim, 50 content.
- Confirm: From recall of Radix, not confirmed in this review (gated by the dialog tests): `AlertDialog` already moves initial focus to its `Cancel` part and does not close on outside click, so the first draft's `onOpenAutoFocus` hack is only needed for typed confirm (focus goes to the input there). Two traps with the Radix parts: `AlertDialog.Action` is a close button and closes the dialog on click, so an async confirm that must stay open while pending (and the typed confirm's `aria-disabled` Danger button) uses our own `Button`, not `AlertDialog.Action`, and closes through the controlled `open` state; `Cancel` can stay `AlertDialog.Cancel` (wrapping our `Button` with `asChild`). Buttons are Cancel and the verb; while pending the confirm button is `loading` and the dialog stays open; on rejection it stays open and shows an inline error block.
- Typed confirm: the dialog lists what is lost (`lost`), then "Type `loop-prod` to confirm" with the string in a mono chip (not a code element reading odd; use `<code>`). Input initial focus. Match is exact, case-sensitive, trimmed. The Danger button is `aria-disabled` (not `disabled`) until it matches; then a "Matches" message with a check glyph appears in a `role="status"` region. Pressing Enter in the input when matching confirms.
- Phone (600px and below): the same Radix content becomes a bottom sheet by CSS: full width, 3px blue top rule, 40 by 6 dither drag handle (visual only in batch 8), max 85dvh, 240ms slide, safe-area padding; buttons stack full width. Spec open decision 12: action first, Cancel last, nearest the thumb. The first draft did this with `flex-direction: column-reverse` over Cancel-first DOM, which makes Tab order run opposite to the visual order (WCAG 2.4.3 and 1.3.2 risk) and was filed as an accepted risk. It is avoidable: dialog content mounts only after the dialog opens, never during server render, so it may read the media query synchronously (`useMediaQuery` with a client snapshot) and render the buttons in the DOM order that matches the visual order for the current tier: Cancel then action on desktop, action then Cancel on phone. Swipe-down dismissal on the handle is gesture-additive in the spec and is deferred out of batch 8 (the visible Cancel button and Esc already close it).
- A11y: Radix labelling (`aria-labelledby` title, `aria-describedby` description), focus trap, `Esc` closes (AlertDialog: Esc cancels), scroll lock. Consumers with scrollable content keep `max-height` with internal scroll. Test: the title and description exist, focus starts on the right element, focus returns.
- Reduced motion: no scale, no slide; opacity cut only.

### 3.13 CommandBar

```ts
interface CommandItem { id: string; label: string; group: string /* "Tools", "Pages", "Actions" first, then your own (#384) */; note?: string /* where it is, at the row's end (#384) */; keywords?: string[]; icon?: ReactNode; onSelect: () => void; href?: string }
interface CommandBarProps {
  open: boolean; onOpenChange: (o: boolean) => void;
  items: CommandItem[];                 // caller filters gated tools out; gated items are never shown disabled
  suggestions?: CommandItem[];          // phone empty query: 4 large suggestions plus the latest tool
  state?: "ready" | "error";            // "error" renders "Search failed. Press Enter to retry." and onRetry
  onRetry?: () => void;
}
function useCommandHotkey(onOpen: () => void): void;   // Ctrl K, Cmd K, "/" outside fields; ignores events inside input, textarea, select, contenteditable
function CommandBarButton(props: ButtonProps & { hint?: string }): JSX.Element;   // visible Search button with the key hint
```

- Radix: `Dialog` plus `cmdk` (`Command`, `Command.Input`, `Command.List`, `Command.Group`, `Command.Item`, `Command.Empty`).
- Desktop: panel 640px, top 15vh, `8px 8px` blue; input row 56px with 3px blue bottom rule and an "Esc" chip; groups with 16px 800 deep labels in normal case; options 44px; selected option pink-tint with 6px navy left bar and a 3px navy outline (forced colours). `Command.Empty`: dot field "No matching command" and "Try a tool name or a page.".
- Phone: bottom sheet at 85dvh tracking `visualViewport` (`use-visual-viewport` sets a `--_vvh` custom property), input pinned at the bottom above the keyboard (56px), results grow upward with the best match nearest the thumb. Implementation: the list container uses `flex-direction: column-reverse`, so the first DOM item (best match, cmdk's top result) renders at the bottom. Keyboard `ArrowUp`/`ArrowDown` semantic: cmdk moves by DOM order, so with a reversed visual order `ArrowUp` would feel inverted; handle it by remapping the keys on phone-width only (hardware keyboards on phones are rare). Rows 56px. Empty query shows 4 large suggestions and the latest tool. Swipe down on the handle, Esc and the back button close it: on open, `history.pushState({rtCommand:true})`; a `popstate` listener closes; on programmatic close, `history.back()` if our entry is on top. This is the fiddliest piece; unit test the history logic with jsdom and Playwright test the real back button.
- Not a form, no 3D (spec). `role="dialog"` from Radix; the list has `role="listbox"` from cmdk.
- Reduced motion: dialog enter is an opacity cut; no result animations.
- Hotkey caveat: `/` must not fire while typing; `Ctrl K` must `preventDefault` to stop browser focus-to-address-bar behaviours.

### 3.14 Table

```ts
// low-level, server-safe, flat exports
Table, TableCaption, TableHead, TableBody, TableRow, TableHeaderCell, TableCell

interface Column<T> { id: string; header: ReactNode; cell: (row: T) => ReactNode; align?: "start" | "end"; numeric?: boolean; mono?: boolean;
  sortable?: boolean; priority?: "high" | "low";   // low-priority columns move under "More" in the stacked phone record
  label?: string;                                  // text used for the dt in stacked records; defaults to header text
}
interface DataTableProps<T> {
  caption: ReactNode;                              // required, visible or visually hidden through captionHidden
  columns: Column<T>[]; rows: T[]; getRowId: (r: T) => string;
  variant?: "plain" | "inked";                     // inked: blue head with 20% navy dots, 20px 800 paper text, 2px navy outer border
  sort?: { columnId: string; direction: "ascending" | "descending" }; onSortChange?: (s) => void;
  selectedIds?: ReadonlySet<string>; 
  state?: "ready" | "loading" | "error" | "empty";
  error?: { message: ReactNode; onRetry: () => void };
  empty?: { title: string; body?: ReactNode; action?: ReactNode };
  stackBelow?: number;                             // default 600; false disables stacked records and uses the scroll region instead
  titleColumnId?: string;                          // which column is the record title in a stacked record
}
```

- Radix: none, native `<table>`, `<caption>`, `<th scope="col|row">`.
- Desktop: head 3px blue bottom rule, weight 800; rows 2px dotted blue separators; numbers right-aligned and `font-variant-numeric: tabular-nums`; ids and hosts in 14px mono; selected row pink-tint with 6px navy left bar (class keyed on `aria-selected` or `data-selected`; tables are not grids, so use `data-selected="true"` plus a visually hidden "Selected" text in the first cell). Sortable header is a `button` inside `th` with `aria-sort` on the `th`; sorting is controlled by the caller.
- States: L renders 5 skeleton rows at the real column widths (each cell a `Skeleton` with the column's width), `aria-busy` on the table. E renders one full-width row with the error block and Retry. M renders one full-width row with the dot field, what is missing, the next action. These replace the tbody content, header stays.
- Phone (width <= 600): stacked records. Approach: render both the `<table>` and a `<ul>` of records in the same component and toggle with CSS media queries (`display: none` removes the hidden variant from the accessibility tree). This avoids a hydration swap and a layout flash, at the cost of double DOM. Guard: stacked list is rendered only when `rows.length <= 100`, otherwise the table scrolls in a `tabindex="0"` region with a sticky first column and a dither-dot edge (no gradient), labelled by the caption (`role="region"`, `aria-labelledby`). Each record: 2px border, 12px padding, 18px 800 title (the `titleColumnId` cell), a `dl` of label and value pairs; low-priority columns go inside a `details`/Collapsible "More". Do not repeat `id` attributes across the two variants (no ids on cells).
- A11y: caption required (TypeScript), `scope` set, sort button name includes the column and the next direction through `aria-label`-free text plus a visually hidden suffix, loading region `aria-busy`, state rows use `role` free table cells.
- Reduced motion: skeleton drift stops.

Sorting on a phone (board B28, #234): with `onSortChange` and a sortable column, the stacked records open with a sort control. `phoneSort` is "list" (default: one native `Select` with every order), "split" (the column in a `Select`, the direction on a button) or "chips" (`FilterChip`s; pressing the chosen one turns the order round). A column's words come from `sortWords`, else "lowest first" and "highest first" when `numeric`, "A to Z" and "Z to A" when not; `sortByLabel` and `unsortedLabel` translate the rest. It stays through loading, so focus is not lost when a sort refetches.

Research tables (board G7, #266): a column's `group` and `total` add the header row over groups and the totals row; `stickyHeader`, `maxHeight` and `actions` are the table's. `CellBar` (server-safe) is a bar beside a number. The data charts (#268 to #270) put their numbers in a `DataTable` too; their spec is `DESIGN.md` 14.8.

### 3.15 LiveChart

```ts
interface ChartPoint { at: number | Date; value: number | null; share?: number }     // null is a missing report: a gap, never zero, never interpolated
interface LiveChartProps {
  points: ChartPoint[];                      // newest last; the component renders the last N (40 desktop, 24 phone)
  yMax: number;                              // fixed Y scale per chart
  unit: string;                              // "queries", used in text
  shareLabel?: string;                       // "blocked": names the share in the legend, readout, tooltips and table (#315)
  title: string;                             // accessible name base
  status: "live" | "paused" | "stale" | "error" | "loading" | "empty";
  pausedSince?: string;
  intervalSeconds: number;                   // expected report interval, shown in the empty state
  onRetry?: () => void;
  tableLabel?: string;                       // "Show as table"
  tableControl?: "link" | "button" | "switch"; // #390: how the reader gets the table; with chartLabel and viewLabel for the switch
  height?: "fixed" | "fill";                 // fill: grows to the row height (240..520px), desktop lg and up
}
function deriveStatus(points: ChartPoint[], opts: { paused?: boolean; staleAfterGaps?: number }): "live" | "stale" | "paused";  // exported helper, default 3 gaps in a row
```

- Radix: `Tooltip` (hover value), and `Disclosure` for "Show as table" (#390; a Collapsible before).
- Render: divs and flex, not canvas or SVG: 2px navy frame, plot 240px (fills on `height="fill"`), 3px navy baseline, one 25% gridline, "Older" and "Newest" labels, legend above. Bars blue with 2px top radius and 1px padding each side; the pink second ink on the lower part uses `mix-blend-mode: multiply` to produce the overprint, and the share is also printed as a number. A gap is a full-height ghost with a 2px dotted deep outline and 30% blue dither, "No report" in the table; a real zero is a 2px bar. A report shifts the row left one slot and the new bar appears at its height with no animation.
- Tooltip with 40 bars: decision made now instead of a batch-9 experiment. One Radix `Tooltip.Root` per bar, each bar a memoized `ChartBar` (`React.memo`, stable props), `open` controlled by `activeIndex === i || hovered === i`. A Tooltip root is a context and a trigger until it opens (the content mounts only when open), so 40 of them are cheap, and it avoids moving one `Trigger` between elements, which Radix does not document as supported. The first draft's single-root idea and its overlay fallback are dropped. Acceptance in batch 9: a tick with new points re-renders only the bars whose values changed (render counter), and the tooltip opens on keyboard `activeIndex` as well as hover.
- Keyboard and a11y: the plot is one tab stop (`role="group"`, `tabindex="0"`, `aria-label` = summary, `aria-describedby` = readout id). Arrow keys move `activeIndex`, Home and End jump, Esc clears; the readout line below updates (`aria-live="off"`, the spec says not a live region). Bars are `aria-hidden`. The summary label is recomputed at most every 30 seconds (a `useThrottledValue` helper), never per tick. "Show as table" is a Disclosure containing `DataTable` with a "No report" row for gaps.
- States: D streaming with the Live badge (the parent renders the badge; the chart only draws). H tooltip. F described. X Paused: bars freeze, readout "Paused since 14:32". L: 40 skeleton bars. E: frame kept, error block and Retry over the dimmed last data. M: dot field, "No reports yet" and the expected interval.
- Phone: 24 bars, 200px high, bars 10px minimum with a 2px gutter, tap a bar to see its value in the readout row (no hover); table view is stacked records (reuse `DataTable`). The tooltip does not render on coarse pointers.
- Reduced motion: points update every 5 seconds through `useTick`, no row slide (there is none anyway).
- Behaviour note: the component does not fetch or stream; the caller pushes `points`. The component snapshots on tick so React renders at the policy rate.

### 3.16 LiveLog

```ts
// #316: LogRow takes any log. LogEntry (`domain` for `subject`, the three DNS results) is deprecated and goes in 1.0.
interface LogRow { id: string; at: Date | number; source: string; subject: string; result: string }
interface LogResultStyle { label: string; look?: "solid" | "dotted" | "mark" | "failed" }
interface LiveLogProps {
  entries: readonly (LogRow | LogEntry)[];   // newest first; may arrive faster than the tick
  label: string;                             // accessible name
  status?: "live" | "paused" | "empty" | "error";
  onRetry?: () => void;
  maxRows?: number;                          // 12 desktop, 8 phone by default
  emptyLabel?: string;                       // "Waiting for the first query"
  results?: Record<string, LogResultStyle>;  // default: the DNS words
  newLabel?: (n: number) => string;          // "3 new queries"; the other fixed words have props too
  paused?: boolean; onPausedChange?: (p: boolean) => void;   // controlled pause (Toggle)
}
```

- Radix: `Toggle` for Pause and Resume (button text "Pause" / "Resume", `aria-pressed`).
- Structure: `div role="log" aria-live="off"` wrapping a `ul` (spec: a `ul` cannot take the log role), 2px navy border, fixed height (12 rows of 48px). Row: time (mono 15px, tabular, 72px), source (15px 700, 96px), domain (mono 16px, `overflow-wrap: anywhere`), result chip (112px, 16px 800). Result chips: Allowed 2px solid navy border; Cached 2px dotted deep border; Blocked a 24px blue square with a 12px pink square overprinted, plus the word. Container query: below 440px the row switches to the two-line phone form (time and chip, then subject).
- Streaming: a `visible` snapshot of the newest `maxRows` entries updates once per tick from `useTick`; new rows enter with `row-in` (420ms ease-out from 16px above, fade); older rows move without animating (only one thing moves at a time). While the pointer is over the list or focus is inside, the snapshot freezes, new entries accumulate in a counter, and a bar appears: "Paused while you read. 3 new." with a "Catch up" button which applies the buffered snapshot. User pause (Toggle) freezes the same way.
- Announcements: `aria-live="off"` on the log; a separate visually hidden polite region announces a summary ("12 new queries") at most every 10 seconds through `use-live-announce`, only when the user has not paused. Defensible reading of "Live regions announce at most once every 10 seconds, politely".
- Phone: 8 rows, two lines each, min 56px, tap row to expand (a `button` row toggling `aria-expanded` with the full domain), pause bar sticks above the list.
- States: D live, X paused, M dot field "Waiting for the first query", E error block with Retry (log frame kept), L skeleton rows.
- Reduced motion: the tick is 5 seconds, entries batch without slide-in or flashing (row-in disabled), the list still updates.
- Test notes: use fake timers; assert that 100 pushes within one tick produce one render commit (spy on a render counter), that hover freezes, and that Catch up applies.

### 3.17 Counter / Readout and Heartbeat

```ts
interface CounterProps {
  label: string; value: number | null;               // null renders an en dash with `reason`
  reason?: string;                                    // "No reports"
  delta?: string;                                     // text, e.g. "+12 in the last minute"
  format?: (n: number) => string;                     // default Intl.NumberFormat
  widthCh?: number;                                   // reserved width in ch, so digits roll without layout shift
  variant?: "kpi" | "readout";                        // kpi: Bricolage 800 wdth 75 32px tabular; readout: Sixtyfour data-md/lg/xl
  size?: "md" | "lg" | "xl";                          // readout sizes
}
interface HeartbeatProps {
  status: "live" | "paused" | "down" | "stale";
  lastReportAt: number | Date | null;                 // renders "Last report 12s ago"; short form "12s ago" on phone
  reportKey: string | number;                         // changes on every report and retriggers the beat
}
```

- Radix: none. Counter markup is a `dl` item (`dt` label, `dd` value) so a counter group uses `<dl>`. Not a live region.
- Digit roll: changed digits roll over 300ms; each digit is a clipped column with the old and new glyph, transform only. A delta is text. Zero is a real value; null is an en dash with the reason visible text. Readout uses Sixtyfour at no smaller than 20px. The `animated` readout (BLED and SCAN axes stepping every 120ms) is cut from batch 7: DESIGN.md describes it as the animated identity treatment, desktop only, not a dashboard counter, and a JS `setInterval` at 8 Hz on top of the 500ms tick contradicts "one DOM update per tick". `Counter` ships the static readout (`BLED 20, SCAN 0`) only. If the animated form is built later, do it as a CSS `@keyframes` using `steps()` on `font-variation-settings` (no JS timer; paused by the reduced-motion rule and on phones), and add an `animated` prop only then.
- Heartbeat: 18px pink dot with 2px navy border, then the status word and "Last report 12s ago" (tabular, 190px minimum width). On each `reportKey` change the dot scales 1.35 to 1 and a ring grows 0 to 12px and fades over 900ms ease-out, once. Retrigger by alternating two identical keyframe names (`rt-beat-a` and `rt-beat-b`, toggled by parity of an internal counter), not by remounting. Rate limit: at most one beat per 500ms per indicator; extra reports only update the text. Paused is a hollow dot, Down a navy square, Stale a dotted outline. The relative time text updates on a 1s interval (a `useTick` slice), "4 min ago" under an hour, absolute `14:02` after, with the absolute value in a Tooltip (spec section 6).
- Phone: heartbeat and status word in one 56px line, "12s ago". Counters two per row at 28px (a `Grid` fixture in docs).
- Reduced motion: no scale, no ring; the dot fills navy for 900ms.
- Safety: cannot flash more than 3 times a second (enforced by the 500ms limit).

### 3.18 Skeleton and ProgressBar

```ts
interface SkeletonProps extends ComponentPropsWithoutRef<"div"> { width?: number | string; height?: number | string; large?: boolean }   // large adds the dotted border
interface SkeletonRegionProps extends ComponentPropsWithoutRef<"div"> {
  loading: boolean; children: ReactNode; fallback: ReactNode;      // fallback is the skeleton layout, matched to final box sizes
  slowAfterMs?: number; errorAfterMs?: number;                      // 3000 "Still loading.", 8000 adds "Your connection looks slow.", 15000 -> onTimeout
  onTimeout?: () => void;
}
interface ProgressBarProps extends Omit<ComponentPropsWithoutRef<typeof RadixProgress.Root>, "value"> {
  value?: number | null;                     // null or undefined is indeterminate
  label: string;
  showPercent?: boolean;                     // determinate: prints the percent as text next to the bar
}
```

- Radix: `Progress` for ProgressBar. Skeleton has none; `SkeletonRegion` sets `aria-busy`, a hidden "Loading" `role="status"` text, blocks are `aria-hidden`.
- Skeleton look: blue dots at 35% on a 6px grid, dotted border for large blocks, shimmer is the grid drifting 6px over 900ms (`background-position`), no gradient sweep. Content fades in over 140ms when loading flips. Timers (3s, 8s, 15s) live in `SkeletonRegion` with a cleanup; after 15s it calls `onTimeout` so the page can switch to the Error state.
- Progress: 12px high, 2px blue border, 6px radius. Indeterminate fills with blue 1.4px dots on a 6px grid drifting 600ms; determinate fills blue plus 5px dither at 0.35. Under reduced motion the drift stops and a static dither shows. Radix sets `role="progressbar"`, `aria-valuenow` omitted when indeterminate.

### 3.19 Tooltip

```ts
interface TooltipProps { content: ReactNode; children: ReactElement; side?: "top"|"right"|"bottom"|"left"; delayMs?: number /* 300 */; asChild?: boolean }
function TooltipProvider(props: { children: ReactNode }): JSX.Element;   // wraps Radix Provider once per app
```

- Radix: `Tooltip`. Paper, 2px navy border, 6px radius, `4px 4px` navy shadow, 16px 700 navy text, padding 6px 12px, 240px max width, 300ms delay, Esc closes, opens on focus as well as hover. Never the only place for information: on coarse pointers the component renders nothing extra (children only) and the docs require the same value to exist in a readout row. z 70.
- Reduced motion: no fade.

### 3.20 EmptyState and ErrorState

```ts
interface EmptyStateProps { title: string; body?: ReactNode; action?: ReactNode /* one Primary Button */; as?: "h2"|"h3" }
interface ErrorStateProps {
  title: string;                     // plain words, blames no one
  body: ReactNode;                   // what the user can do
  onRetry?: () => void;
  homeHref?: string;
  code?: string;                     // mono error code with "Copy details"
  variant?: "error" | "not-found";   // not-found uses the same layout without red: "That page is not here."
  focusOnMount?: boolean;            // default true: moves focus to the heading, role="alert" once
}
interface OfflineBarProps { since: string /* "14:02" */; }       // persistent sunk-paper bar above the bottom nav; "You are offline. Showing data from 14:02."
```

- Radix: none (Phone: the "Details" sheet reuses `Dialog` through `DialogContent`).
- Empty: dot-field panel with a 2px dotted blue border, 26px heading saying what is missing, one sentence why, one Primary button. Error: 56px red strip with a triangle glyph, 2px navy border, plain heading, what to do, Retry (Primary), link home, mono code and "Copy details" (clipboard with a done toast or a "Copied" text swap). Focus moves to the heading with `tabindex="-1"` and `role="alert"` once. Display face for 404 and splash: Climate Crisis at YEAR 2050 at 40px and up, only when the page opts in via a `splash` prop; the plain heading always renders beside it (spec 2.6 rule 6); off on phone.
- Phone: one button full width at the bottom of the content; the code and Copy details sit in the "Details" sheet; the offline bar sits above the bottom bar and is not covered by it.
- Reduced motion: none (static).

### 3.21 SiteHeader, BottomBar, Footer, SkipLink

```ts
interface NavItem { label: string; href: string; icon?: ReactNode; current?: boolean; external?: boolean; hideOnPhone?: boolean }
// SiteHeader and Footer are server-safe: no function props, so a Server Component can render them.
interface SiteHeaderProps { wordmark: ReactNode; wordmarkHref: string; items: NavItem[]; search?: ReactNode /* a <CommandBarButton/> (client) passed as a node */; linkComponent?: ElementType /* e.g. next/link, a client component reference; default "a" */; secondaryNav?: ReactNode /* #312: a second group, at every width */; phoneLinks?: "hidden" | "stacked" /* #312 */ | "inline" /* #387: two rows, with NavItem hideOnPhone for the links that don't fit */; wordmarkFrame?: "line" | "shadow" | "label"; linksAlign?: "end" | "center"; sticky?: boolean; ground?: string /* #422, board B34 */ }
// Server-safe: links in one row of segments; the current one is filled and ticked.
interface SegmentedNavProps { label: string; labelHidden?: boolean; items: NavItem[]; linkComponent?: ElementType }
// BottomBar is a client component (visualViewport, keyboard hide); it takes data and a component reference, never a render function.
interface BottomBarProps { items: NavItem[] /* four destinations */; search?: { onOpen: () => void }; more?: ReactNode /* Dialog sheet content */; linkComponent?: ElementType }   // max five slots
interface FooterProps { wordmark: ReactNode; links: { label: string; href: string; external?: boolean }[] }
function SkipLink(props: { targetId: string; children?: ReactNode }): JSX.Element;
```

- Radix: none in nav; "More" opens a `Dialog` sheet (reuse `DialogContent` with the sheet look). The spec lists no primitive for navigation.
- SiteHeader (desktop, 900px and up): wordmark left (22px 800, no underline), links right (18px, 28px gap), Search button at the far right with its key hint; 3px blue rule under, full-width rule with content aligned to the content box. Hidden below 900px by CSS (`display: none` removes it from the accessibility tree). Current item: `aria-current="page"`, weight 800, navy, 5px pink underline.
- BottomBar (below 900px): fixed, paper, 3px blue top rule, 64px plus safe area, 5 equal slots of at least 64px, never six (TypeScript tuple of max length 4 plus search/more slot, enforced by type, a dev assertion otherwise). 24px glyph over a 14px 700 label, labels always visible; current: label 800, filled navy glyph, 5px pink bar across the top, `aria-current="page"`; A shifts the glyph 2px down on sunk paper; F is a 3px inset ring. In an effect it sets `data-bottom-bar="true"` on `body`, used only for toast placement (a toast appears after interaction, so the late attribute causes no shift); page padding comes from the `Page bottomBar` prop and a media query (3.1). It hides while the keyboard is up: `use-visual-viewport` detects a drop over 150px (token `nav.bar-hide-keyboard-threshold`) and sets a `hidden` attribute (display none keeps it out of the a11y tree while typing). The phone header is wordmark only (`SiteHeader` renders a reduced header below 900px).
- One primary `<nav>` in the accessibility tree per breakpoint: header nav and bottom nav both exist in the DOM, CSS hides one with `display: none` at each breakpoint; both carry `aria-label="Primary"`; because the hidden one is `display: none` it is out of the accessibility tree, so exactly one named `Primary` navigation exists at any width. The first draft's sentence on this was garbled. Test it in Playwright at both widths with an accessibility snapshot (jsdom does not evaluate media queries, so this is a browser test).
- Bars never cover a focused element: pages and focusable elements get `scroll-padding-bottom: calc(var(--rt-layout-bottom-bar) + 16px)` from `Page bottomBar`.
- Footer: 3px blue rule above, 24px top padding, wordmark 20px 800 left, links (18px, 28px gap, 44px high) right, wraps with an 8px by 24px gap; phone links stack into 48px rows above the bar's reserved space.
- SkipLink: first tab stop, visible on focus, z 100, targets `main`.
- Reduced motion: none beyond transition removal.

### 3.22 Cassette (2D, SVG)

```ts
interface CassetteProps extends ComponentPropsWithoutRef<"svg"> {
  name: string;                         // label window text (display face, misregistered)
  reels?: "idle" | "live" | "off";      // 7s, 2.4s live feed, stopped; hover or focus of a linked parent switches to 1.2s via CSS custom property
  state?: "tape" | "empty";             // empty shows "No tape" (spec: E and M)
  tilt?: false;                         // 2D never tilts; tilt belongs to the app's 3D build
  decorative?: boolean;                 // default true: aria-hidden, the page carries the name in text; when false it gets role="img" and a <title>
}
```

- Belongs in core (a 3D cassette is the consuming app's, built from `./three`; DESIGN.md 10.1). Spec 3.8 described a CSS-built 2D cassette; the request here said SVG, and 3.8 now describes the SVG build (open item 6): same 520 by 330 footprint (viewBox `0 0 520 330`), same geometry (body radius 16, pink shell, 2px navy border, label window with misregistered name and blue band, tape window 296 by 88 with 3px navy border, two 56px reel hubs with navy spokes, blue multiply trapezoid, four screws). It scales fluidly by CSS (`inline-size: 100%` with `max-inline-size` from `--rt-layout-cassette-max` 760px and a minimum matching the phone scale), so the scale rules (0.5 at 400 and below, 0.6 at 600 and below, 0.85 at 601 to 899, then `clamp(0.85, column/520, 1.46)`) become `width: clamp(260px, column, 760px)` per breakpoint and swapping with the 3D build causes no shift.
- Text in SVG: the name uses `<text>` with the CSS `font-family: var(--rt-display-font, var(--rt-font-family-text))`; ghost copy is a second `<text aria-hidden>` offset by `--rt-misreg-md-x` and `-y`. Multiply overprint through `mix-blend-mode` on SVG groups (supported in modern browsers; verify in Safari). Reels animate by CSS `transform: rotate()` with `transform-box: fill-box; transform-origin: center`, durations from the `reel` motion tokens; reduced motion stops them. Hover/focus speed-up is keyed on the nearest ancestor with `data-cassette-link` (`a:hover > svg`), so keyboard focus on the cassette's link behaves like hover (spec 4.1).
- Server-safe (no hooks, no state).
- A11y: default decorative with `aria-hidden="true"` and `focusable="false"`; when not decorative, `role="img"` and `<title>`. The hero text carries the name regardless.
- Phone: static (`reels` forced to `off` below 600px unless live feed? spec: phone 2D only, reels may turn; keep CSS turning at idle speed, off under reduced motion).

### 3.23 Title, Steps and Disclosure (boards B26 and B27, #313, #325)

All three are server-safe: no hooks, no `"use client"`.

- `Title`: `children` is a string, because the words are printed again in `aria-hidden` copies (`.rt-title__ghost`). `as` ("h1" to "h3"), `size` ("display", "name", "heading"; none under 40px), `look` ("print", "bright", "layered"), `face="display"` for the page's `--rt-display-font`, and `plain` for a face with its own shadow. The two pink checks (`check-css-vars.mjs`, `check-react-dist.mjs`) let only a selector that ends in `__ghost` set pink as its colour.
- `Steps`: `items` of `{ title, body?, content? }`, `start`, `headingAs`, `stepLabel`, `look` ("filled", "track", "numeral"). The content moves beside the text by a container query at 900px, so it follows the list's width and not the window's.
- `Disclosure`: `summary`, `children`, `look` ("row", "button", "link") and every `<details>` attribute (`open` for how it starts, `onToggle`, `name` for a group).

Tests: `title.test.tsx`, `steps.test.tsx`, `disclosure.test.tsx`; `title-steps-disclosure.spec.ts` in a browser.

### 3.24 Menu (board B35, #424)

`Menu` and its parts `MenuLinks`, `MenuChoice` and `MenuActions`: client components on a native `details` element, with no Radix.

- **Why not Radix's DropdownMenu:** its list is not in the server's HTML, so links would need the scripts, and `role="menu"` is for an application's commands, not for links or a setting.
- `Menu`: `label` (any node), `align` ("start", "end"), `currentLook` ("fill", "tick", "bar"), `dangerLook` ("mark", "fill"), `phone` ("under", "sheet"), `closeLabel`, and the `<details>` attributes but `open`.
- `MenuLinks`: `label`, `items` of `{ label, href, current?, icon? }`, `linkComponent`. `MenuChoice`: `label`, `options` of `{ value, label, icon? }`, `value` or `defaultValue`, `onValueChange`, `name`. `MenuActions`: `items` of `{ label, onSelect, icon?, destructive? }`.
- The tick is always in the HTML and CSS shows it by `aria-current` or `:checked`, so an uncontrolled choice works before the scripts run.
- An action shuts the list and focuses the button before `onSelect` runs, so a dialog that it opens gives the focus back to the button.
- The list is placed by CSS, and a `MutationObserver` on `open` moves it back onto the screen before the next paint. CSS anchor positioning is above the browser floor. It is not in a portal, so a box that clips or scrolls cuts it off.

Tests: `menu.test.tsx`; `menu.spec.ts` in a browser. The site's header is built on it.

## 4. Cross-cutting rules the implementation must enforce

- No `emoji`, no arrow glyph in link text, no all-caps, no letter-spacing, no blur shadows, no pink or red text (CSS lint plus a unit test that scans the built CSS for `text-transform: uppercase`, `letter-spacing` and any `color:` that resolves to pink or red tokens: check by listing custom property names `--rt-ink-pink`, `--rt-ink-red` used in `color:` declarations).
- One focus ring definition in `base.css` (`--_ring`), 3px solid, colour from the semantic `focus.ring` variable (navy light, paper dark), offset overrides per control (3 inline, 4 buttons, 2 fields). Never `outline: none` without replacement; the CSS lint flags `outline: none` and `outline: 0`.
- Radix attributes never stripped: each Radix-backed component has a test that snapshots the set of `role`, `aria-*`, `data-state` attributes of the root.
- Status never relies on colour: tests check word and glyph presence for each status variant.
- Strings: component default strings (Cancel, Pause, Resume, Retry, "Catch up", "Show as table", "Loading", "No report") are English defaults on optional props (`pauseLabel`, `catchUpLabel`, …), nothing more. The first draft added a `RisoProvider` with a `LabelsContext`; i18n is out of scope, a context adds a client boundary to otherwise server-safe components, and it can be added later without changing any prop. Cut.
- Next.js: no component imports `next/*`. Link-like components take `asChild` or `linkComponent`.
- Server/client boundary: a Server Component cannot pass a function prop into a client component, and cannot call a function exported from a `"use client"` file. Consequences for the API: components that need render functions or callbacks as their main input (`DataTable.columns[].cell`, `CommandBar.items[].onSelect`, `Switch.onCheckedChange`, `ConfirmDialog.onConfirm`, `LiveChart.onRetry`) are client components and the docs say "use from a client component or a thin client wrapper"; helper functions are exported from files with no directive; `Tooltip`, `Dialog` and friends take `ReactNode` content (allowed) rather than render props. Link-like components take `asChild` (client) or `linkComponent` (a component reference), never a render function. The Next smoke app (batch 0) renders one Server Component page importing `Page`, `Grid`, `StatusBadge`, `SiteHeader` and a client wrapper around `Button`, `TextField` and `LiveLog`, to prove the boundary.
- SSR: nothing reads `window`, `document`, `matchMedia` or `navigator` during render; hooks use `useSyncExternalStore` with server snapshots, effects for the rest. `test/ssr.test.tsx` renders every component with `react-dom/server` `renderToString` and asserts no throw and no hydration warnings when hydrated with `hydrateRoot` against the same props.

## 5. Testing

Tooling: Vitest (jsdom environment) for unit and interaction, `@testing-library/react` and `@testing-library/user-event`, `@testing-library/jest-dom` matchers, and Playwright (Chromium) for what jsdom cannot evaluate. Per component, a test file with these groups: renders each state, interaction, a11y, ssr.

- Accessibility: use `axe-core` through a 20-line local helper `test/axe.ts` exposing `expectNoA11yViolations(container, rules?)`, with `color-contrast` disabled in jsdom (jsdom has no layout or computed colour). Rationale over `vitest-axe` or `jest-axe`: `jest-axe` targets Jest and `vitest-axe` is a small fork with uncertain upkeep; owning a tiny wrapper around `axe-core` avoids a dependency whose matcher typing already breaks across Vitest majors. If a maintained `vitest-axe` is current at install time, swapping it in is a mechanical change; decide at install. Contrast is covered separately (below).
- Contrast: the tokens' contrast table in section 2.3 is already checked by `scripts/contrast.mjs` and `contrast-pairs.json` (run by `npm run contrast`); the React package does not duplicate it. Add a pair there if a component introduces a new text-on-fill combination (for example navy on the Cached badge fill). Per-component contrast is verified in Playwright with `@axe-core/playwright` against the built Storybook (bare story URLs) at light theme, one story per state.
- jsdom setup (`test/setup.ts`): `matchMedia` mock with a controllable store (`setMedia("(pointer: coarse)", true)`), `ResizeObserver`, `IntersectionObserver`, `scrollIntoView`, `hasPointerCapture`, `releasePointerCapture`, `PointerEvent` for Radix; `vi.useFakeTimers()` helper for tick-driven components; `requestAnimationFrame` shim.
- Interaction tests (user-event, no fireEvent where avoidable):
  - Button: click, keyboard Enter and Space, `aria-disabled` swallows clicks and still takes focus, loading keeps the same width (grid-stacked labels, asserted in Playwright, not jsdom), swaps the label and fills the status element.
  - TextField: label association, error linked by `aria-describedby`, `aria-invalid`, the error block renders only when the caller passes `error`, and `focusFirstInvalid` focuses the first `aria-invalid` control (the blur-not-keystroke rule is a docs recipe, tested in the story's play function).
  - Checkbox, RadioGroup, Switch: keyboard toggle, arrow keys in radios, async switch flips only after success and stays on failure.
  - Select: desktop opens a listbox, typeahead, value change, hidden input submits in a `form`; coarse pointer renders a native `select` (set media mock before render, assert after effects).
  - Dialog and ConfirmDialog: focus trap, focus returns to trigger, Esc, initial focus on Cancel (input for typed confirm), the confirm button stays open while pending, DOM button order per tier, typed confirm disabled until exact match, case sensitivity, trimming, Enter confirms.
  - Toast: working to done under one id leaves one toast, done auto-dismisses at 5s with fake timers, hover pause, undo runs the inverse then shows "Undone", error stays and has Retry, F8 focuses the viewport.
  - CommandBar: hotkeys do not fire in inputs, filtering, group labels, gated items absent, empty state, error row retry, history push and popstate close.
  - Table: sort buttons set `aria-sort`, loading renders 5 rows, error and empty rows, both stacked and table variants exist in the DOM.
  - LiveChart: gap is not zero (no bar height class, "No report" in the table), arrow-key navigation updates the readout, `deriveStatus` returns stale after three gaps, summary label updates at most every 30s.
  - LiveLog: tick batching, hover freeze, Catch up, pause toggle, row cap, announcements at most once per 10s.
  - Heartbeat: beat class alternates, rate limit at 500ms, reduced motion path.
  - Layout: class and custom property output for spans and `WrapList` (the real layout is verified in Playwright).
- Playwright against the static Storybook build, opening bare stories (`iframe.html?id=<story>&viewMode=story`) in a page whose real viewport Playwright sets, so queries respond to the real width without relying on Storybook's toolbar: `emulateMedia({ reducedMotion: "reduce" })` (assert animations are `none` by `getAnimations()`), a coarse pointer context (`hasTouch: true`, `isMobile: true`, width 390) to check 48px targets (assert `boundingBox` height >= 48 on every interactive element in a fixture) and native select, hover and focus-visible computed styles for each button variant, forced-colors (`emulateMedia({ forcedColors: "active" })`) screenshot sanity, `@axe-core/playwright` with colour contrast on, bottom bar versus top nav accessibility snapshot at 390 and 1280, `history.back` closing the command sheet, and the column counts for WrapList and Grid at the 2.10 widths. Screenshots are not compared pixel by pixel in CI (no baseline maintenance cost); a manual visual diff happens on the docs app.
- Type tests: `expectTypeOf` for the constrained props (Button `asChild` excludes `loading`, BottomBar max items).
- CI minutes (the owner has hit billing limits on another repo): run lint, `build:react`, `check:css-vars`, `test:react` in one job and Playwright in the same job after it, only when files under `packages/core/src/react`, `apps/storybook`, or the token sources changed (path filter). Build Storybook once and reuse the static output for every Playwright test; do not run the Storybook test-runner or `addon-vitest` in CI in the first batches (the jsdom suite and bare-story Playwright tests cover the same ground without a second runner). Install Chromium only (no WebKit or Firefox; macOS and Windows matrices are out). Cache the npm store and the Playwright browsers. Expect a unit run of tens of seconds and Playwright of a couple of minutes (estimates, unmeasured).

## 6. Reference app: Storybook (`apps/storybook`)

Decision: Storybook (the current major at install; 11.0.3 on 2026-12-09) with `@storybook/react-vite`, `@storybook/addon-a11y` and `@storybook/addon-docs`. Nothing else in the first batches (no `addon-vitest`, no interactions addon, no test-runner, no Chromatic).

Why this replaces the first draft's hand-built Vite docs app:
- `docs/STATUS.md` records "Storybook is the reference app for components" and "build the components in small batches, each with Storybook stories and tests". The first draft overrode a decision the owner had already made, on grounds that do not hold.
- The draft said Storybook's canvas "approximates" viewport behaviour. It does not: the viewport addon resizes the preview iframe, so `@media` and `@container` rules respond to the real frame width, and Playwright opening `iframe.html?id=...` bare gets the true viewport anyway.
- A hand-built docs app means writing and maintaining the iframe frame, index, state-matrix pages, controls and a11y panel, all of which Storybook provides. For one maintainer that is more code than a Storybook config.
- Storybook's supported Vite range was last looked up for 9 (minimum Vite 5); for 11 it is unverified. The playground is on Vite 8. Batch 0 checks it with `npm ls vite` after installing. If Storybook does not accept Vite 8, `apps/storybook` pins its own Vite 7 (it is a separate workspace package, and the playground stays on 8); only if that also fails, fall back to the Vite docs app described in the first draft (route by hash, one page per component, same-origin `frame.html` route instead of `srcdoc`). The package's tests and CSS do not depend on the choice.
- CI cost: `storybook build` runs once per qualifying PR in the same job as the unit tests, with the output reused by the Playwright step. No separate test-runner job, no visual-regression service. A build is on the order of a minute (estimate, unmeasured), which is the main cost of choosing Storybook over the leaner docs app; it is the price of following the recorded decision.

Shape:
- Stories next to components (`button/button.stories.tsx`), CSF 3 with `satisfies Meta`. Each component has one `States` story rendering the D, X, L, E, M matrix (H, F and A are exercised by Playwright and by hand), plus one story per documented composition for layout.
- `.storybook/preview.ts` imports the built `tokens.css` and `react/styles.css` (from the workspace link, so the same files consumers get), declares `@layer theme, base, riso-tape, components, utilities;` first, and loads the self-hosted fonts. Toolbar globals: reduced motion (sets `data-reduce-motion="true"` on `<html>` of the preview), a decorator toggle for "no reset / Tailwind Preflight / modern-normalize" (the layer-and-reset acceptance in 1.3), and the viewport addon with the presets 390, 900, 1120, 1280, 1440, 1680, 1920. A theme toggle stays out until dark ships.
- `addon-a11y` runs axe in the panel for manual use; the CI a11y gate remains jsdom `axe-core` plus `@axe-core/playwright` on bare stories.
- Stories import from the package by workspace link to `dist` for the smoke path and from `src` via a Vite alias for development, so a story failing only against `dist` points at the exports map.
- A throwaway Next 16 consumer (`scripts/smoke-next`, generated in a temp directory) is built by hand, first in batch 0 against a stub component pair (one server-safe, one client) to settle the directive, CSS import, `sideEffects` and layer-order assumptions, and again before each release against the real package. It is not a CI job.
- `apps/storybook` is a private workspace package (not published), not deployed in batch 1.

## 7. Build order, batches, acceptance checks

Small batches; each ends with `build:react`, `check:css-vars`, `test:react` green and the Storybook stories for that batch visible. Any batch may stop there.

**Batch 0: Tooling, skeleton and a one-off Next smoke (no components)**
- Done in two parts (2026-12-09). Part 1 (#70): the tsdown build (`scripts/react-build-options.mjs`, used by `tsdown.react.config.mjs` and by a test that builds `test/fixtures/react-src` and checks the output, replacing the snippet in 1.2), `tsconfig.react.json`, `build-react-css.mjs`, `check-react-dist.mjs` and `check-css-vars.mjs` (each tested on fixtures), `styles/layers.css` and `styles/base.css`, Vitest `node` and `react` projects, and the React steps in `build` and `check`. React and React DOM are optional peers, so a tokens-only install does not pull them in. CI showed that Rolldown keeps a module's leading `"use client"` in its own chunk, so the `banner` in 1.2 is dropped (it emitted the directive twice); `check-react-dist` still asserts exactly one per client chunk. `publint` and `attw` are not wired yet (tsdown needs them installed). Part 2 (#74): the Storybook 11 shell in `apps/storybook` (CSF 4; ground, motion and viewport toolbars; a colour-roles story), built in CI by a `storybook (build)` job, and the roles audit below. Storybook 11 accepts Vite 8 (`@storybook/react-vite` peer range `^6.3 || ^7 || ^8`), so open item 10 is settled. The Next 16 smoke moves to batch 1, where it has real components to import, and runs in CI rather than by hand (the local machine is slow). The `internal/` hooks and `test/setup.ts` / `test/axe.ts` move to the batch that first uses them, since batch 0 has nothing to test them against. The roles audit (which `--rt-color-*` roles batches 1 to 5 need) comes as a table in part 2; any token it adds gets its own issue.
- Roles audit (2026-12-09). Every colour the batch 1 to 5 components draw maps to a role `tokens.css` already defines, so no token is added. Ink accents (dots, bars, dither) use raw `--rt-ink-*` as 1.3 allows.

  | Component | State or part | Role |
  |---|---|---|
  | Page, Section | page | `surface-page` (or the section ground) |
  | Button primary | fill, text, shadow | `fill-primary`, `fill-on-primary`, `shadow-primary` |
  | Button secondary | fill, text, border, shadow | `surface-raised`, `text-primary`, `border-strong`, `shadow-secondary` |
  | Button deep | fill, text, shadow | `fill-secondary`, `fill-on-secondary`, `shadow-secondary` |
  | Button ghost | text, hover border | `text-primary`, `border-rule` (dotted) |
  | Button danger | fill, text, shadow | `state-danger`, `state-on-danger`, `shadow-secondary` |
  | Button disabled | fill, border, text | `surface-raised`, `border-disabled` (dashed), `text-disabled` |
  | Button loading | ink bar, squares, reel | `--rt-ink-pink` (primary bar), `--rt-ink-blue`, `--rt-ink-navy` |
  | All controls | focus ring | `focus-ring` |
  | Link | text, hover, hover underline | `link-default`, `link-hover`, `link-underline-hover` |
  | TextField | border, fill, text, helper, placeholder | `border-strong`, `surface-raised`, `text-primary`, `text-secondary`, `text-disabled` |
  | TextField | focus shadow | `shadow-primary` |
  | Error block | fill, text, left bar | `surface-sunk`, `text-primary`, `--rt-ink-pink` |
  | StatusBadge Live | fill, text, dot | `fill-primary`, `fill-on-primary`, `--rt-ink-pink` with a `border-strong` edge |
  | StatusBadge Paused | border, text | `border-outline`, `text-primary` |
  | StatusBadge Down | fill, text, glyph | `state-down`, `state-on-down` |
  | StatusBadge Stale | border, fill | `border-strong` (dotted), `surface-sunk` |
  | StatusBadge Cached | border | `border-outline` (dashed, board B11) |
  | Chip public, sign in, down | fill or border, text | `fill-primary`/`fill-on-primary`; `border-outline`/`text-secondary`; `state-down`/`state-on-down` |
  | Filter chip on | fill, text | `fill-primary`, `fill-on-primary` |
  | Heartbeat | dot, edge, text | `--rt-ink-pink`, `border-strong`, `text-primary` |
  | LiveLog | frame, Allowed, Cached, Blocked | `border-strong`; `border-strong`; `border-outline` (dashed, as the Cached badge); `--rt-ink-blue` square with `--rt-ink-pink` overprint |

  One naming trap: `--rt-color-state-live` is blue, but the Live badge is a navy fill (`DESIGN.md` 3.6), so the badge uses `fill-primary`, and `state-live` stays for live accents such as chart bars. No token changes.
- Create `tsdown.react.config.ts`, `tsconfig.react.json`, the `react` project in `vitest.config.ts`, the scripts in 1.4, `src/react/index.ts` (empty), `styles/layers.css`, `styles/base.css`, `internal/` hooks, `test/setup.ts`, `test/axe.ts`, the root `workspaces` change, and the `apps/storybook` shell with the preview file from section 6.
- List the `--rt-color-*` roles each batch 1 to 5 component needs against what `dist/css/tokens.css` defines; add any missing role to `tokens/tokens.json` (with a contrast pair if it is a new text-on-fill combination) before writing component CSS.
- Accept, build: a throwaway server-safe file and a throwaway client file build; `check-react-dist` proves exactly one `"use client"` on the client chunk and none on the server-safe one, and fails when a server-safe file gains a hook import; `publint` and `attw` (esm-only mode) pass through the tsdown options; `dts` is produced (or the `tsc` fallback is adopted and recorded here); `check-css-vars` fails on a deliberately wrong variable and on a `var()` inside an `@media` condition, and passes after fixing them; `npm test` still runs the token tests under node and the react project under jsdom, and `npm run check` is green.
- Accept, consumer smoke (by hand, not CI; a throwaway Next 16 app in a temp directory using the Tailwind v4 global CSS with the layer block from 1.3): a Server Component page imports the server-safe file and the client file from the barrel and renders both; production build succeeds; the built page still has the `styles.css` rules (checks the `sideEffects` fix); a Tailwind utility class on a component beats the component's own rule and a component rule beats Preflight; the client chunk list for a page that imports only the server-safe export is inspected for unrelated client modules (decides whether the `./react/layout` subpath in 1.2 is needed).
- Accept, Storybook: it builds and renders a token swatch story under the pinned Vite version; if Vite 8 is rejected, apply the fallback in section 6 and record it.

**Batch 1: Layout primitives** (`Page`, `Section`, `Grid`, `GridItem`, `Measure`, `WrapList`; `SkipLink` is built with navigation)
- Next 16 smoke (moved from batch 0): a CI job packs the core package, generates a throwaway Next 16 app with the Tailwind v4 layer block from 1.3, and runs a production build of a Server Component page that imports `Page`, `Grid` and `WrapList`. It checks that `styles.css` survives the build (the `sideEffects` fix) and that a Tailwind utility on a component beats the component rule. Add a client component to it as soon as one exists (batch 2).
- Accept: one story per 2.10 composition; Playwright on bare stories asserts WrapList columns 2, 2, 2, 3, 3, 4, 5 at 900, 1120, 1280, 1440, 1680, 1920 and 2328 (tool-row track 400px; computed from the margin and gap rules, for example 1120 gives 1041.6px of content for two columns of 400px plus a 20px gap), the 2200px ceiling (the content box stops growing at a 2328px viewport and the ground keeps going), a 16px page margin at 390px and 600px (not the clamp's 21px), and the 60% fill assertion on the fixtures; `Page`, `Grid` and `WrapList` render from the Server Component in the batch-0 smoke app with no `"use client"` in their chunks.

**Batch 2: Button and Link** (plus icons and `Misreg` stub if needed)
- Shipped (2026-12-10, #90). `radix-ui` became a dependency of the core package (for `Slot`). The Playwright checks are in `apps/storybook/playwright/button.spec.ts`. `Misreg` was not needed.
- Ghost and danger buttons agreed on board B10 (2026-12-09): ghost hover is the dotted blue border by default, with the sunk fill and the blue underline as opt-in variants; danger is red with a navy shadow, plus a quiet danger (secondary look and a red square) for list rows.
- Accept: all six variants, the three ghost hovers and the three loaders, and every state in Storybook; hover lift 2px, shadow 6px, press 4px verified by computed style; `aria-disabled` focusable; loading keeps the same width and fills the status element; 44px/48px target assertions; reduced motion computed `transition-duration: 0s`; axe clean; Link underline 3px and offset 4px.

**Batch 3: TextField and TextArea** (with `FieldShell` and `focusFirstInvalid`)
- Shipped (2026-12-10, #91). `FieldShell` stays internal. `className` goes on the wrapper; `inputClassName` and `textAreaClassName` reach the control. The Playwright checks are in `apps/storybook/playwright/field.spec.ts`.
- Accept: label, helper and error ids wired; error block only when `error` is passed; focus to first invalid; the validate-on-blur recipe story works; phone attributes pass through; 3px error border; placeholder never replaces label; axe clean in each state; scroll-margin rule present in CSS.

**Batch 4: StatusBadge, Chip and Heartbeat**
- Shipped (2026-12-10, #93). `LiveStatusBadge` takes `reportKey` for its beating dot. Radix `ToggleGroup` with `type="multiple"` renders `role="toolbar"`, not `group`. The Heartbeat's absolute time is a `<time dateTime>`; the Tooltip comes with batch 7. Checks in `apps/storybook/playwright/status.spec.ts`.
- The Cached badge and the red Down status are agreed on board B11 (2026-12-09).
- Accept: five statuses each with word and glyph; `StatusBadge` has no directive and `LiveStatusBadge` does; Down is red with navy text (assert token usage, not colour literals); `LiveStatusBadge` announcements debounce; heartbeat alternating keyframes and 500ms rate limit proven by fake timers; reduced-motion path; `deriveStatus` helper tested. (Chip and Heartbeat sit here because LiveLog and the dashboard need them.)

**Batch 5: LiveLog** (with `useTick`, `use-live-announce`, `Toggle`)
- Shipped (2026-12-10, #94). `use-live-announce` was folded into LiveLog and LiveStatusBadge (one throttled polite region each) rather than shared. `status` takes "live", "loading" or "error"; empty comes from no entries. The one-update-per-tick check counts DOM mutations of the list. Checks in `apps/storybook/playwright/live-log.spec.ts`.
- Accept: 100 events in one tick give one commit; hover and focus freeze with the "Paused while you read. N new." bar and Catch up; pause toggle; 12 rows desktop and 8 phone; announcements at most every 10s; two-line form under 440px container width; reduced-motion 5s batching with no slide; axe clean; keyboard reachable.

**Batch 6: Form controls** (Checkbox, RadioGroup, Switch, Select)
- Gate (design review loop, `docs/STATUS.md` item 8): The switch and the select list have no canvas board yet. Draw them on the design canvas and get the owner's opinion before this batch builds them; the rest of the batch may go ahead.
- Accept: Radix attributes intact (snapshot); async switch semantics; Select desktop listbox and phone native swap with no layout shift in the 390px story; form submission works with `name` for both Select variants.

**Batch 7: Feedback primitives** (Skeleton, SkeletonRegion, ProgressBar, Tooltip, Counter, EmptyState, ErrorState, OfflineBar)
- Accept: skeleton timers 3s, 8s, 15s; progress determinate and indeterminate; tooltip on focus; counter digit roll with reserved width (no layout shift measured), static readout only; null renders an en dash and reason; error state focuses its heading once.

**Batch 8: Toast and Dialog/ConfirmDialog**
- Gate (design review loop, `docs/STATUS.md` item 8): The error toast have no canvas board yet. Draw them on the design canvas and get the owner's opinion before this batch builds them; the rest of the batch may go ahead.
- Accept: toast state machine tests; screen reader announcement pass for Working to Done (manual, NVDA or VoiceOver) recorded in the component's Storybook docs page; ConfirmDialog initial focus rules; typed confirm; phone sheet look at 390px with the DOM button order matching the visual order at both widths; focus return; `AlertDialog.Action` is not used for the async or typed confirm.

**Batch 9: Table/DataTable and LiveChart**
- Accept: stacked records in the 390px story; state rows; sort semantics; chart keyboard navigation and readout; gaps; one Tooltip root per memoized bar with only changed bars re-rendering on a tick; chart summary label throttled; chart table alternative.

**Batch 10: Navigation and CommandBar** (SiteHeader, BottomBar, Footer, SkipLink, CommandBar, hotkey)
- Accept: one primary `nav` per breakpoint in the Playwright accessibility snapshot; bottom bar hides when the visual viewport shrinks by more than 150px (emulated); command sheet back-button close; hotkeys; 56px input row and 44px options.

**Batch 11: ToolCard, Tracklist, Cassette (SVG)**
- Accept: whole-card link name; locked still links to sign-in; horizontal form when spanning two tracks (container query); tracklist name does not wrap as the cell narrows (40px floor); cassette has the same 520 by 330 ratio at each scale and reels stop in reduced motion.

**Batch 12: Release hardening**
- Done (2026-12-10, #113) for the release side: the size budget and per-component JS sizes (`scripts/size-report.mjs`), the packed-content check (`scripts/check-pack.mjs`), and the smokes run against the release tarball itself. The README usage guide is still to do.
- Re-run the Next 16 smoke app against the real package (batch 0 ran it against stubs), size budget check (CSS under 28 KB gzip and 240 KB raw, raised from 20 KB and 144 KB on 2026-12-22 (#337), JS per component reported), README usage guide with the import order (tokens.css, optional grounds.css, then react styles.css, and the layer order block for Tailwind), and `npm pack --dry-run`. There is no CHANGELOG: `release.yml` writes the release notes from Conventional Commit subjects, and publishing is automatic on promotion to `main` (staged on npm until the owner approves it). See open item 15 for when `./react` first ships.

## 8. Open items and risks

1. Per-chunk `"use client"` through the tsdown `banner` function is confirmed in tsdown's source (Rolldown `postBanner`, once per chunk). Unconfirmed until batch 0: that unbundle-mode output names match the source-path lookup, that `dts` works unbundled, and that TypeScript 7 (the playground's version) is usable by the dts plugin. The `tsc` emit fallback in 1.2 removes all three.
2. Variable names are settled (`--rt-*`, checked by `check-css-vars`). Whether a semantic role exists for every role a component needs is checked in batch 0.
3. Toast Working to Done in place needs a screen-reader pass. Radix announces once at mount from a short-lived `role="status"` element (assertive for foreground, polite for background), so the resolution announcement comes from the provider's own hidden live regions.
4. Select phone swap after hydration may flash the desktop trigger on phones; measured in batch 6, fall back to native-first rendering if visible.
5. **Settled (B11, 2026-12-09):** `Cached` is a dashed deep border with a stacked-discs glyph, so its border differs from Stale's dotted one even without colour.
6. **Settled (#277, 2026-12-14):** the cassette shipped as SVG (#102), and `DESIGN.md` 3.8 now describes the SVG build.
7. `cmdk` React 19 support and the exact `radix-ui` minor must be confirmed at install (cmdk was not looked up in this review). Radix umbrella dev-compile cost in a consumer is watched in the smoke app.
8. ~~Dark theme is not shipped.~~ Shipped 2026-12-22 (#116): role variables did most of it, plus the `base.css` inks and a few dark rules that stop at an inner theme.
9. Any component need not covered by a token (for example the Cached glyph size, literal query widths such as 680px) is added to `tokens/tokens.json` (and `DESIGN.md`) rather than hard-coded.
10. Settled (2026-12-09): Storybook 11 accepts Vite 8, and CI builds `apps/storybook` on Vite 8.
11. Barrel versus Server Components: whether Next pulls unused client chunks for a barrel import is settled by the batch-0 smoke build, with `./react/layout` as the prepared remedy.
12. The spec says Error toasts are `role="alert"`; Radix uses `role="status"` with `aria-live="assertive"`. Treat the spec text as describing the behaviour and update the wording.
13. Fonts: decided in STATUS item 6a (core ships `css/fonts.css`). Until it lands, the README states the `@font-face` requirement and Storybook loads Google Fonts like the playground.
14. Grounds and components (1.3): **decided (owner, 2026-12-09)**: the proposal in 1.3 stands. Components with no surface follow the section ground; surface components keep their own paper roles without `data-rt-ground-label`. Which shadow a surface component casts on a non-paper ground was decided on board B25 (owner, 2026-12-22, #103): the ground's own shadow ink (`DESIGN.md` 2.11).
15. Release timing for `./react`: **decided (owner, 2026-12-09)**: option (c), held `dev` until batch 1 was complete. **Revised the same day:** the owner promotes when they ask for a release, whatever batch `dev` is on; component work merges into `dev` as usual, so a release can carry a partial `./react` export (v0.3.0 carried an empty one).

## 9. Revision notes (adversarial review, 2026-12-07)

Changes from the first draft, in order of impact. Each is applied in the sections above.

1. Reference app switched from a hand-built Vite docs app to Storybook 9, because `docs/STATUS.md` records Storybook as decided and the draft's objection (iframe viewport) was wrong.
2. `sideEffects: false` would let webpack-family builds drop the bare CSS import; it is now `["**/*.css"]`. The claim that the delivery model "avoids the sideEffects problem" is removed.
3. Tailwind v4 layer order: declaring "riso before utilities" is not enough, since layer order follows first appearance. The consumer's one-line `@layer theme, base, riso-tape, components, utilities;` is specified, and the reset is scoped to `.rt-*` rather than global.
4. `var()` is invalid in `@media` and `@container` conditions; the draft used it for breakpoints and the card container query. Literal widths, checked against `tokens.json`. The `GridItem` `trackMin` container-query idea is removed as unimplementable.
5. `"use client"` set is computed from source files carrying the directive, not a directory regex that named non-existent folders and would have marked helper functions as client. `StatusBadge` split into a server-safe badge and a client `LiveStatusBadge`. Server/client prop rules (no function props across the boundary, helpers in directive-free files) added; `SiteHeader` and `Footer` made server-safe with `linkComponent` instead of `renderLink`.
6. `exports` use `default`, not `import`; tsdown's built-in `publint` and `attw` replace separate dev dependencies; `pnpm` corrected to npm; existing `build` and `check` scripts left alone with `build:all` and `check:all` added; Vitest `projects` so the existing bare `vitest run` does not run React tests under node; root `workspaces` gains `apps/*`.
7. Page margin is 16px at 600px and below (the clamp alone gave about 21px); bottom bar padding comes from a prop and a media query, not a body attribute set after hydration.
8. Button loading width is held by a CSS grid stack instead of a layout effect; a status element announces loading because a name change on a focused button is not reliably spoken; `asChild` and `loading` made exclusive.
9. Dialog: `AlertDialog.Action` closes the dialog, so async and typed confirms use our `Button`; AlertDialog already focuses Cancel; phone button order is done by DOM order from a synchronous media query (dialog content never server-renders) instead of `column-reverse`, removing an accepted WCAG 2.4.3 risk. Swipe-to-dismiss on the sheet deferred.
10. Toast: Radix foreground toasts are `role="status"` with assertive live, not `role="alert"`; the extra window-blur listener and module-level `toast` export removed; `duration` change on a mounted Root restarts the timer and is tested.
11. Cut as over-engineered for the batches that carry them: `useFieldValidation`, `LabelsContext`/`RisoProvider`, the animated Sixtyfour `setInterval`, single-root chart tooltip with an overlay fallback (replaced by one memoized Tooltip root per bar), duplicate WCAG contrast test (the token agent already ships `contrast.mjs`).
12. Acceptance fixes: the WrapList column check listed 7 results for 5 widths; the widths and results are now 900 to 2328 and verified by arithmetic. Batch 0 gains a hand-run Next 16 smoke build so the directive, CSS and layer assumptions are tested before any component depends on them, not at batch 12.

## 10. Revision notes (reconciled with the shipped token build, 2026-12-09, #68)

1. Variable names match `dist/css/tokens.css` and `grounds.css` (`--rt-*`). Component-private variables are `--_*` (the plan's `--rt-ring`, `--rt-track`, `--rt-vvh` and the GridItem `--span-*` were renamed so `check-css-vars` accepts them). The page margin is a clamp between the two margin tokens. The display face is the one documented consumer input, `--rt-display-font`. Overprint blending reads `--rt-ground-blend` with a `multiply` fallback.
2. The cascade layer is `riso-tape` (with `riso-tape.reset`, `.base` and `.components` sublayers), as STATUS item 4 records, not `riso`.
3. Grounds (`DESIGN.md` 2.11) added to 1.3: what the spec fixes, and a proposal for which components follow the ground (open item 14). Storybook gets a ground toolbar.
4. Fonts follow STATUS 6a (core ships `css/fonts.css`).
5. Tooling matches the repo: Vitest 5 with the existing `vitest.config.mjs` split into projects; React build and tests folded into `build` and `check`, which CI and the release already run; Storybook 11 and tsdown 0.23.9 are current, and Storybook 11's Vite 8 support is unverified.
6. Batches 2, 4, 6 and 8 are gated on their missing canvas boards. Batch 12 drops the changelog and the separate publish decision, since releases are automatic. Release timing for `./react` added as open item 15 (owner chose to hold promotions).
7. The plan's batches 0 to 5 map to STATUS item 5, and 6 to 11 to item 6.
