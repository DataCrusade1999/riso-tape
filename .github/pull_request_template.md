## Summary

<!-- What does this PR do, and why? -->

Closes #<!-- issue number -->

## Migration (breaking changes only)

<!-- Delete unless the change is breaking (docs/versioning.md): before 1.0 that is a `feat` with no `!`, from 1.0 a title with `!`. What consumers search for and what they write instead. /merge-pr puts this into the squash commit as its footer: `Migration:` before 1.0, `BREAKING CHANGE:` from 1.0. -->

## Type of change

- [ ] Feature
- [ ] Bug fix
- [ ] Chore / refactor / tooling
- [ ] Docs only

## Test plan

<!-- How was this verified? Commands run, manual steps, screenshots or Storybook links if UI. -->

- [ ] `npm test` passes
- [ ] Contrast check passes (if tokens changed)
- [ ] Checked in Storybook or the playground (if UI)

## Checklist

- [ ] No unrelated changes bundled in
- [ ] `DESIGN.md` updated if this changes documented behaviour
- [ ] Token change follows [docs/tokens.md](https://github.com/DataCrusade1999/riso-tape/blob/dev/docs/tokens.md): no near-duplicate, tier chosen, contrast pair added, breaking changes marked with `!` (if tokens changed)

## Component definition of done (React components only)

See [docs/components.md](https://github.com/DataCrusade1999/riso-tape/blob/dev/docs/components.md). Delete this section if no component changed.

- [ ] Passes `DESIGN.md` 10.1: props in, no fetching, no product names, no `next/*` imports
- [ ] Typed props with JSDoc, small API, flat named exports, exported from `src/react/index.ts`
- [ ] Server-safe or client, stated on the docs page
- [ ] Every applicable state (default, hover, active, focus, disabled, loading, error, empty) styled, with reduced-motion and forced-colours forms
- [ ] Only `--rt-*` roles and private `--_*` variables; design bans hold; new text-on-fill pairs added to the contrast table
- [ ] Tests: each state renders, interaction, axe, SSR and hydrate
- [ ] Storybook: `States` story and an MDX docs page from `apps/storybook/templates/component-docs.mdx`
- [ ] Board reviewed by the owner if the look is new; consumer smokes green
- [ ] `docs/STATUS.md` updated
