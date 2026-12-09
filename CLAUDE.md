# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

riso-tape is a design system (two-colour risograph look: blue and fluorescent pink ink on cool paper) built for ashutosh-pandey.com and reusable elsewhere. **Read `docs/STATUS.md` first**: it holds every decision, the ordered plan and the known issues. Keep it current when work lands or a decision changes. `DESIGN.md` is the spec; section 11 records decisions and defaults.

## Commands

Root (npm workspaces: `packages/*` and `apps/*`):

```
npm ci
npm run build      # token build -> packages/core/dist
npm test           # vitest; its global setup rebuilds dist first
npm run check      # build + contrast check + tests (what CI and the release run)
npm run contrast -w @datacrusade1999/riso-tape
```

Single test: `cd packages/core && npx vitest run -t "<test name>"`.

Storybook (`apps/storybook`, private workspace; CI builds it in the `storybook (build)` job): `npm run build` first, then `npm run storybook -w apps/storybook` (http://localhost:6006) or `npm run build -w apps/storybook`.

The playground is **not** a workspace. It has its own lockfile:

```
cd playground && npm ci
npm run dev        # http://localhost:5173
npm run build      # tsc -b + vite build; prints chunk sizes
npm run lint       # oxlint
```

The local machine is slow, so prefer letting CI run full builds: push to `dev` and read `gh run` output.

## Architecture

- **Tokens:** `tokens/tokens.json` (W3C DTCG) is the single source. `packages/core/scripts/build.mjs` (Style Dictionary 5) emits `dist/css/tokens.css` (`--rt-*` vars; light in `:root`, dark in `[data-theme="dark"]`), `dist/css/theme.css` (Tailwind v4 `@theme` blocks that only reference `--rt-*` vars, plus literal breakpoints), `dist/tokens.js` + `.d.ts`, and a copy of `tokens.json`. `scripts/tokens-lib.mjs` holds the shared alias resolution and naming.
- **Contrast gate:** `packages/core/contrast-pairs.json` mirrors the table in `DESIGN.md` 2.3. `scripts/contrast.mjs` fails if a gated pair is under its minimum **or** if a computed ratio no longer matches the ratio the spec prints, so a colour change means updating the tokens, `DESIGN.md` and the pairs file together. Never lower a threshold to pass.
- **Playground** (`playground/`, the R3F prototype): `App.tsx` lazy-loads `three/Scene.tsx` only after first paint and only on desktop with WebGL; phones and touch devices never request it and keep the SVG fallbacks in `src/fallbacks/`. One shared WebGL canvas with drei `View`s portalled into HTML slots. `three/RisoMaterial.ts` does the riso look in a shader (Bayer dither, multiply overprint, misregistration), with no postprocessing. `sim.ts` is a pure, seeded `step(state, cfg)` simulation. Its state drives `DnsPanel.tsx`, and a mutable `shared` ref feeds the 3D reels every frame. Budget: the lazy `Scene` chunk stays under 200 kB gzip.
- Planned (see STATUS): React components under `packages/core`'s `./react` export, styled with plain CSS on the token variables, with Storybook. Also a separate `packages/3d` (`@datacrusade1999/riso-tape-3d`).

## Workflow rules

- **Every change except a minor docs fix starts with a GitHub issue and a branch off `dev`** named `<type>/<issue>-<slug>` (e.g. `feat/12-dns-tooltip`). Its PR into `dev` closes the issue (`Closes #12`) and is squash-merged. The PR title becomes the commit subject, so it must be a Conventional Commit; the `pr title` check enforces the format. Minor docs fixes may be pushed straight to `dev`.
- Every new commit is signed: squash merges into `dev` by GitHub, direct pushes by the owner's GPG key. (Commits promoted to `main` by rebase before #46, such as `91fbe7c` and `31e3a2f`, are unsigned and stay that way.) `main` only takes `dev` via a promotion PR merged with a **merge commit**, which GitHub signs, so `dev`'s signed commits and every `feat`/`fix` subject reach `main` unchanged and the release tag points at a Verified commit (owner's decision, 2026-12-08, #46; rebase merges stripped the signatures). Afterwards `dev` fast-forwards to `main` (`/merge-pr` does this; no force push). Local clones follow on their own: a SessionStart hook in `.claude/settings.json` runs `.claude/hooks/sync-dev.mjs`, which fast-forwards, resets or rebases the local `dev` and sets `pull.rebase` for the repo. Required checks on main: `core (build, contrast, test)`, `playground (typecheck, build, lint)`, `dependency review`, `promotion guard`. Renaming a CI job means updating the `main-promotion` ruleset. Claude merges PRs and cuts releases here without asking (owner's standing approval, 2026-12-08), always through the `merge-pr` skill (`.claude/skills/merge-pr`, or `/merge-pr [n]`): it gates on the checks, waits for both bot reviews, Codex (which runs only when a PR opens; comment `@codex review` after pushing, but never again once Codex has passed the PR with a clean review or a 👍) and CodeRabbit (which reviews once when a PR opens, configured entirely by `.coderabbit.yaml`; comment `@coderabbitai review` only after a substantial push), and triages each finding: fix on the branch, file a `review-followup` issue, or decline with evidence. It also previews the release and verifies it afterwards.
- **Commit subjects must be Conventional Commits.** `.github/workflows/release.yml` derives the semver bump from them on every push to `main`: `!`/`BREAKING CHANGE` gives major, `feat` minor, `fix`/`perf`/`revert` patch, anything else nothing. It only counts commits touching `packages/core` or `tokens`. The version is stamped on the runner; never bump `package.json` by hand.
- End commit messages with `Signed-off-by: Ashutosh Pandey <ashutosh.pandeyhlr007@gmail.com>`.
- Actions must be pinned by full SHA, and only GitHub-owned actions and `ossf/*` are allowed. Add any other action owner to the repo's allowed list first.
- riso-tape is public and generic. Before adding a component, check `DESIGN.md` 10.1: it belongs here only if another project could use it unchanged (props in, no fetching, no product names or site copy). Site-specific pages are built in the consuming app (`supreme-enigma` for ashutosh-pandey.com).
- Visual changes start on the design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx, copy in `design/canvas/`): draw the new or changed board, get the owner's opinion, then change `DESIGN.md`, the tokens and the code, and refresh the copy.
- Design bans and rules (no green, pink never carries text, red only for failures, banned fonts and patterns, display faces only at 40px+) are listed in `DESIGN.md` and the "Decisions made" section of `docs/STATUS.md`. Check them before any visual change.
- Browser checks: verify layout at 1120, 1440, 1920 and 390 px. Save screenshots under `.shots/` (gitignored). Delete any `.playwright-mcp/` folder a Playwright session leaves behind.
