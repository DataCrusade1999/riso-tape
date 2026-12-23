# Contributing to riso-tape

Thanks for wanting to help. riso-tape is a small, opinionated design system with one maintainer, so the way in is a little different from most repos.

## Where to start: Discussions

Issues and pull requests are maintainer-only; a workflow closes ones opened by anyone else. Start in [Discussions](https://github.com/DataCrusade1999/riso-tape/discussions):

- **Bug reports:** what you did, what you expected, what happened, and the package version. Confirmed bugs become issues.
- **Q&A:** installing and using the tokens and components.
- **Ideas:** a token, a component or a change to the spec.

Security problems go to a [private advisory](https://github.com/DataCrusade1999/riso-tape/security/advisories/new), never to a public thread ([SECURITY.md](SECURITY.md)).

## What belongs in core

A component belongs here only if another project could use it unchanged: props in, no data fetching, no product names or site copy ([`DESIGN.md`](DESIGN.md) 10.1). Site pages are assembled in the consuming app. Finished 3D objects belong to the app too; core ships building blocks.

## From idea to release

1. **Idea** in Discussions.
2. **Board.** Every new or changed look starts as a board on the design canvas, and the maintainer gives an opinion there before any spec, token or code changes. Every variant that passes the rules ships as an opt-in option, with the picked one as the default.
3. **Issue** with scope and acceptance criteria, in a milestone.
4. **Branch and PR** off `dev`, named `<type>/<issue>-<slug>` (for example `feat/12-dns-tooltip`), closing the issue. PRs are squash-merged into `dev`; `dev` reaches `main` through a promotion PR when the maintainer chooses. A promotion cuts a release only when it carries a `feat`, `fix`, `perf`, `revert` or breaking commit touching `packages/core` or `tokens`; docs-only promotions release nothing.

## Rules that are checked

- **Tokens.** [`tokens/tokens.json`](tokens/tokens.json) is the single source; never edit `dist/`. Naming, tiers and how to add, change or deprecate a token: [docs/tokens.md](docs/tokens.md).
- **Colour changes** update `tokens.json`, the contrast table in `DESIGN.md` (2.3, 13.1 for Bands, or 14.1 and the data-ink figures in 14.3 for Gazette, once its pairs are gated) and `packages/core/contrast-pairs.json` in the same PR. The contrast gate fails if a pair falls under its minimum or no longer matches the ratio the spec prints. Never lower a threshold to pass.
- **Component CSS** is plain CSS on `--rt-*` variables in the `riso-tape` cascade layer: no colour literals, no CSS-in-JS, no blur, no linear or conic gradients (radial gradients are allowed for dither dots, `DESIGN.md` 2.1), nothing above the browser floor (README, Browser support). Radix supplies behaviour only.
- **Design bans** (`DESIGN.md` 8, 13.3 and 14.5): in Overprint pink never carries text and there is no green; in Gazette the data inks never carry text or status; in every theme every status has a word and a shape, display faces stay at 40px and up, and every animation has a reduced-motion form.
- **Tests.** Each component has tests beside it (axe and clean hydration included) and Storybook stories for every variant and state; build and script changes have tests in `packages/core/test`.
- **Required checks:** `core (build, contrast, test)`, `playground (typecheck, build, lint)`, `dependency review` and, on promotions, `promotion guard`. `npm run lint` runs oxlint over the whole repo, after a build. `npm run check` runs the core checks locally.

## Commits and versions

- PR titles (which become the squashed commit subjects) are [Conventional Commits](https://www.conventionalcommits.org/): `feat`, `fix`, `perf`, `revert`, `refactor`, `build`, `chore`, `ci`, `docs`, `style`, `test`. The `pr title` check enforces it.
- The release derives the version from them: `feat` is a minor, `fix`, `perf` and `revert` a patch, `!` or `BREAKING CHANGE` a major. Never bump `package.json` by hand.
- Removing or renaming a token path, a `--rt-*` variable, an export or a CSS file is breaking: deprecate it first ([docs/tokens.md](docs/tokens.md), Deprecating a token) and add a migration note ([docs/versioning.md](docs/versioning.md)).
- Commits on `dev` and `main` are signed.

## Code of conduct

Be kind and specific. Critique the work, not the person.
