# Token governance

How riso-tape's tokens are named, tiered, added, changed and retired. `tokens/tokens.json` (W3C Design Tokens format) is the only source; everything in `packages/core/dist` is generated from it by `packages/core/scripts/build.mjs`. `DESIGN.md` 9 describes the groups; this guide is the contract for changing them.

## Naming

A token's path in `tokens.json` gives every output name. Path segments are lowercase kebab-case words; a number is the value in pixels only for the `space` scale (`space.16` is 16px).

| Output | Rule | `ink.blue` | `color.light.text.primary` |
|---|---|---|---|
| CSS variable (`dist/css/tokens.css`) | `--rt-` plus the path joined with `-`. `color.light.*` and `color.dark.*` drop the theme segment and share one name: light sets it in `:root`, dark overrides it in `[data-theme="dark"]` | `--rt-ink-blue` | `--rt-color-text-primary` |
| Tailwind v4 (`dist/css/theme.css`) | Only these groups are mapped, always as `var(--rt-*)`: `ink`, `paper`, `night`, `overprint` and the light roles as `--color-*`; `font.family` as `--font-*`; `typography.desktop` as `--text-*`; `radius`, `shadow`, `motion.easing` as `--radius-*`, `--shadow-*`, `--ease-*`; `breakpoint` as literal `--breakpoint-*`. No `--spacing-*`: Tailwind keeps its 4px base | `bg-ink-blue` | `text-text-primary` |
| JS (`dist/tokens.js`) | The same path, nested, with resolved values | `tokens.ink.blue` | `tokens.color.light.text.primary` |

So a rename is a rename in all three outputs at once. Never pick a name for how it reads in one output only.

## Tiers

Every top-level group belongs to exactly one tier. `test/build.test.mjs` checks that this table lists every group in `tokens.json` and nothing else.

| Tier | Groups | What it means |
|---|---|---|
| Primitive | `ink`, `paper`, `night`, `overprint`, `ground`, `dither`, `misreg`, `font`, `display-face`, `space`, `radius`, `border`, `breakpoint`, `three` | Raw values named by what they are (a colour, a step, a face). No knowledge of where they are used. |
| Semantic | `color`, `focus`, `shadow`, `motion`, `typography`, `layout`, `target`, `z` | Named by purpose (text, border, hover, dialog). Usually aliases of primitives. Themes swap at this tier. |
| Component | `component` | Values one component needs that no semantic token covers. Alias a semantic token where one fits. |

Rules:

- Components use semantic roles. Raw `--rt-ink-*` is allowed only for decoration (dots, bars, dither, overprint), never for text, surfaces or borders that carry meaning (`docs/plans/react-components.md` 1.3).
- A component token aliases a semantic or primitive token wherever the value already exists; a new literal there needs a reason in the PR.
- Primitives never alias semantic tokens. Semantic tokens never alias component tokens.

## Adding a token

All in one PR:

1. **Look for a near-duplicate first.** Search `tokens.json` and `dist/css/tokens.css` for the value and for the purpose. If a token already has the value and the purpose fits, use it. If the value matches but the purpose differs, add a semantic or component token that aliases it rather than a second literal.
2. **Pick the tier** from the table above, and the group within it. A new top-level group also needs a row in the tier table.
3. **Name it** by the naming rules. Check the CSS variable and, if the group is mapped, the Tailwind name.
4. **Contrast:** if it creates a new text-on-fill or border-on-fill pairing, add the pair to `packages/core/contrast-pairs.json` and the table in `DESIGN.md` 2.3. `npm run contrast` fails on a pair under its minimum or on a ratio that no longer matches the spec.
5. **Docs:** update `DESIGN.md` where the token's group or use is described, and the token count (README and `DESIGN.md` 9; `test/build.test.mjs` checks both).
6. **Design review:** a visible change starts as a board on the design canvas (see `design/canvas/README.md`).

## Changing a value

The token's path is the public API; its value is the look. Until the versioning policy (#114) is written, treat these as **breaking** (a `!` commit, a major release):

- removing or renaming a token, which removes its CSS variable, Tailwind utility and JS key;
- changing a token's `$type`;
- moving a token from a group Tailwind maps to one it does not (its utility disappears).

These are **not breaking** (a `fix` or `feat` commit): a new value for an existing token (a colour, a duration, a size), adding a token, or adding a dark-theme override. A value change that lowers a gated contrast pair is not allowed at all: the contrast check blocks it, and its threshold is never lowered to pass.

## Deprecating a token

1. Add DTCG `$deprecated` to the token with a message that names the replacement: `"$deprecated": "Use color.text.primary."`. The build keeps emitting a deprecated token unchanged, so nothing breaks yet.
2. Point the old token at the new one as an alias where the values match, so the two cannot drift.
3. Keep it for at least one minor release. The release that deprecates it says so in its commit body, which lands in the release notes.
4. Remove it in the next major release (a `!` commit). The commit body is the migration note: old name, new name, and what to search for (`--rt-...`, the Tailwind utility, the JS path).
