# Component definition of done

Every component in the `./react` export meets this contract before its PR merges. The plan (`docs/plans/react-components.md`) gives each component's props and acceptance checks; this page is the bar they all share. The PR template carries the same list as a checklist.

## 1. It belongs here

- It passes `DESIGN.md` 10.1: another project could use it unchanged. Everything comes in through props; it fetches nothing and names no product, site or page.
- It imports nothing from `next/*` or any router. Link-like components take `asChild` (Radix `Slot`) or a `linkComponent` reference, never a render function.

## 2. API

- Props are typed and every public prop has a JSDoc comment saying what it does and its default.
- The API is small. Props extend the native element's props with `ComponentProps<"button">` (React 19: `ref` is a plain prop, and `ComponentPropsWithoutRef` would drop it), so `className`, `style`, `data-*`, `aria-*` and `ref` pass through. Add a prop only for something the native element cannot express.
- Exports are flat and named (`DialogContent`, not `Dialog.Content`); no default exports. The component is exported from `src/react/index.ts`.
- English default strings sit on optional props (`pauseLabel`, `retryLabel`). There is no labels context.
- It is either **server-safe** (no directive, no hooks, no Radix, no required function props) or **client** (`"use client"` as its first line). Its docs page says which. Helpers a Server Component might call live in files with no directive. `check-react-dist` enforces the split.

## 3. Variants, sizes and states

- Variants and sizes are the ones the spec and the boards name, keyed on `data-variant`, `data-size` and ARIA attributes (`aria-disabled`, `aria-busy`, `aria-invalid`, `aria-current`), not on extra classes.
- The state matrix covers every state that applies: default, hover, active (press), focus, disabled, loading, error and empty. The spec's D/H/F/A/X/L/E/M key (`DESIGN.md` section 3) says which apply. A state that does not apply is listed as "not a state" on the docs page, with the reason.
- Hover rules sit inside `@media (hover: hover)`. Every animation or transition has a `prefers-reduced-motion` form and a `[data-reduce-motion="true"]` form. Targets are 44px, and 48px on a coarse pointer or at 600px and below.

## 4. Styling

- Plain CSS in the component's folder, classes prefixed `rt-`, every rule inside the `riso-tape` cascade layer.
- Colour comes from the semantic `--rt-color-*` roles; raw `--rt-ink-*` only for ink decoration (dither, ghosts, overprint, loader bars). No colour literals and no `var()` that is not a token, a grounds variable or a private `--_x`. `check-css-vars` and `check-react-dist` enforce both.
- The design bans hold (`.claude/rules/design.md`). For the shipped Overprint theme: pink never carries text, no green, red only for failures, a word and a shape on every status, display faces only at 40px and up, no letter-spacing, no uppercase, no blur shadows.
- A new text-on-fill pair is added in the same PR, following "Adding a token" in `docs/tokens.md`: `DESIGN.md` 2.3, `contrast-pairs.json` and the pair count in `test/build.test.mjs`.
- Semantic roles only: native elements first, ARIA only to add what HTML lacks, Radix attributes never stripped. The full checklist is `docs/accessibility.md`.

## 5. Tests

Beside the source as `<name>.test.tsx`, using the helpers in `packages/core/test/react/`:

- **Render:** each variant and each state in the matrix renders, with the attributes the CSS keys on.
- **Interaction:** `user-event` for clicks, keyboard and focus; fake timers (`timers.ts`) for anything on a tick.
- **Accessibility:** `expectNoA11yViolations` on each state.
- **SSR:** `expectCleanHydration` renders on the server and hydrates with no warnings.
- **Media:** `setMedia` for reduced motion and coarse pointer where behaviour changes.
- **Browser:** layout, computed style, real contrast and media features are checked by the Playwright story checks on the built Storybook (#85), not in jsdom.

## 6. Storybook

- A stories file in `apps/storybook/stories/` (`button.stories.tsx`), importing the component from `@datacrusade1999/riso-tape/react` (the built package, as a consumer would) and using `preview.meta` and `meta.story`. Stories stay out of `packages/core`, so the package has no Storybook imports.
- A `States` story that renders the whole state matrix on one canvas, plus one story per variant or composition the acceptance list names.
- A docs page (`apps/storybook/stories/<name>.mdx`) copied from `apps/storybook/templates/component-docs.mdx`, filled in: purpose, when to use, when not to use, common mistakes, props, states, keyboard map, accessibility notes, server-safe or client.

## 7. Review

- A new look was drawn on the design canvas and the owner gave an opinion before the code (`.claude/rules/design.md`). Variants the board explored that pass the rules ship as opt-in props.
- The Next and Vite consumer smokes stay green.
- `docs/STATUS.md` and the plan record what landed and anything deferred; a deferred acceptance item becomes an issue.
