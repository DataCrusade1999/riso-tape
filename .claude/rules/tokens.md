---
paths:
  - tokens/**
  - packages/core/scripts/**
  - packages/core/contrast-pairs.json
  - packages/core/package.json
  - packages/core/test/*.mjs
  - packages/core/test/properties.test.js
  - docs/tokens.md
---

# Tokens and the core build

Commands live in the root `CLAUDE.md`. This file is the per-area detail.

- **Other dark backgrounds** are `night.option.*`, `band.night.option.*` and `gazette.night.option.*`: `build.mjs` turns each into a `[data-rt-night="<name>"]` block that points the theme's own night colours at them. Add one with its pairs in `contrast-pairs.json` and its row in `DESIGN.md` 2.2, 13.6 or 14.10. Gazette's other light pages are `gazette.page.option.*` (`data-rt-page`), each naming its dark partner in `$extensions` (14.2). *(Enforced: `test/build.test.mjs`.)*
- **`tokens/tokens.json` (W3C DTCG) is the single source.** `scripts/build.mjs` (Style Dictionary 5) emits `dist/css/tokens.css` (`--rt-*` vars; light in `:root` and `[data-theme="light"]`, dark, Bands and Gazette in `[data-theme="dark"]`, `[data-theme="bands"]` and `[data-theme="gazette"]`, and the dark Bands and Gazette with `[data-scheme="dark"]` beside it (`DARK_SCOPES` in `tokens-lib.mjs`), which reuse the light role names; a ground with `nightOf` is another ground's dark form and gets no `data-rt-ground` name of its own; Bands primitives are the `band` group, Gazette's the `gazette` group), `dist/css/theme.css` (Tailwind v4 `@theme` blocks that only reference `--rt-*` vars, plus literal breakpoints), `dist/css/page.css` (opt-in page styles, copied from `src/css/page.css`), `dist/tokens.js` + `.d.ts`, and a copy of `tokens.json`. `scripts/tokens-lib.mjs` holds the shared alias resolution and naming. Never hand-edit `dist/`.
- **Values use the DTCG 2025.10 object forms:** colour `{colorSpace, components, hex}`, dimension and duration `{value, unit}`. `cssValue()` in `tokens-lib.mjs` turns them into CSS strings; anything new that prints a value goes through it, or the output reads `[object Object]`. The exported `tokens.json` carries these forms too, so consumers see a change to them.
- **Naming, tiers, adding, changing and deprecating tokens:** `docs/tokens.md`. A build test checks its tier table against the tokens.
- **Contrast gate.** `contrast-pairs.json` mirrors the tables in `DESIGN.md` 2.3 and, for Bands (ids prefixed `bands:`), Gazette (`gazette:`) and the shared data inks (`data:`), 13.1, 14.1 and 14.3. `test/data-inks.test.mjs` recomputes the ink separation with `scripts/ink-separation.mjs`. `scripts/contrast.mjs` fails if a gated pair is under its minimum **or** if a computed ratio no longer matches the ratio the spec prints. A colour change therefore means updating `tokens.json`, `DESIGN.md` 2.3 and the pairs file in the same PR. Never lower a threshold to pass. *(Enforced: `npm run contrast -w @datacrusade1999/riso-tape`, part of `check`.)*
- **A colour change is a visual change**: it starts on the design canvas (see `design.md`).
- **Fonts.** `scripts/build-fonts.mjs` copies Latin and Latin Extended woff2 files from the Fontsource dev dependencies into `dist/fonts/` and writes one `dist/css/fonts/<face>.css` per face: family renamed to the token's name, `font-display: swap`, licence copied. Its `FACES` map is the list of shipped faces, and `SCRIPTS` the Indian scripts' (#263): their script's subset only, no Latin, and a `:root:lang()` rule that puts the face first on a page in its languages. Adding a face to `font.family` means adding it to `FACES` and its Fontsource package. Use a static `@fontsource` package when no token uses the face's axes (the variable files are several times larger). Check glyph coverage (letters, digits, colon, percent) before shipping a face (`DESIGN.md` 2.6 rule 8). *(Enforced: build tests check every web font named in the tokens has a face file, swap and a licence; coverage is not checked.)*
- **Release impact.** `release.yml` counts only commits touching `packages/core` or `tokens`. Renaming or removing a token path, a `--rt-*` variable, an export or a CSS file is a breaking change: the commit needs `!`, and the deprecation rules in `docs/tokens.md` apply first.
- The build tests in `test/build.test.mjs` run against `dist/`; vitest's global setup runs the full `npm run build` (tokens, fonts, the React build and `./three`) first, so a failing test is a real failure, not a missing build.
