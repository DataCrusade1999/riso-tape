# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

riso-tape is a design system with three themes, built for ashutosh-pandey.com and reusable elsewhere: **Overprint** (the default, a two-colour risograph look: blue and fluorescent pink ink on cool paper), **Bands** (a loud five-colour theme on an Aurora ground, `DESIGN.md` 13; tokens, grounds, status badges, panels, the call to action and the Storybook switch are built, #191) and **Gazette** (for dense civic data: carbon chrome on a lilac ground, with eight data inks shared by every theme, `DESIGN.md` 14; colours, contrast gate, grounds, data inks, the existing components and the Storybook switch built, the rest tracked in #257). **Read `docs/STATUS.md` first**: it holds every decision, the ordered plan and the known issues. Keep it current when work lands or a decision changes. `DESIGN.md` is the spec; section 11 records decisions and defaults.

## Commands

Root (npm workspaces: `packages/*` and `apps/*`):

```
npm ci
npm run build      # tokens, fonts, the React build, then ./three -> packages/core/dist
npm test           # vitest; its global setup rebuilds dist first
npm run check      # build + contrast + CSS-var lint + publint/attw + tests (what CI and the release run)
npm run contrast -w @datacrusade1999/riso-tape
```

Single test: `cd packages/core && npx vitest run -t "<test name>"`. Vitest has three projects: `node` (`test/**/*.test.mjs`, the build and script tests), `react` (jsdom; `src/react/**/*.test.tsx` and `test/react/`) and `three` (jsdom; `src/three/**/*.test.ts`); run one with `--project react`. React tests use the helpers in `test/react/` (`axe.ts`, `ssr.tsx` for hydration, `timers.ts`, `media.ts`).

Storybook (`apps/storybook`, private workspace; CI builds it in the `storybook (build)` job): `npm run build` first, then `npm run storybook -w apps/storybook` (http://localhost:6006) or `npm run build -w apps/storybook`. The Playwright story checks run against the built `storybook-static`: `npx -w apps/storybook playwright install chromium` once, then `npm run test:e2e -w apps/storybook` (CI's "Story checks" step).

The playground is **not** a workspace. It has its own lockfile:

```
cd playground && npm ci
npm run dev        # http://localhost:5173
npm run build      # tsc -b + vite build; prints chunk sizes
npm run lint       # oxlint
```

The local machine is slow, so prefer letting CI run full builds: push to `dev` and read `gh run` output.

## Architecture

Per-area rules live in `.claude/rules/` and load when you touch that area's files: `tokens.md` (tokens, core build, contrast gate, fonts), `react.md` (components, CSS checks, tests, Storybook), `playground.md`, `ci.md` (workflows, rulesets, release), `design.md` (visual rules). Each rule says which check enforces it, or that nothing does.

- **Tokens:** `tokens/tokens.json` (W3C DTCG, 2025.10 object forms) is the single source. `packages/core/scripts/build.mjs` (Style Dictionary 5) emits `dist/css/tokens.css` (`--rt-*` vars: light in `:root`, dark and Bands in `[data-theme="dark"|"bands"]`), `dist/css/grounds.css` (opt-in grounds, `data-rt-ground="<name>"`), `dist/css/theme.css` (Tailwind v4 `@theme`), `dist/tokens.js` + `.d.ts` and `tokens.json`. A contrast gate (`contrast-pairs.json`) ties the colours to the tables in `DESIGN.md` 2.3 and 13.1.
- **Fonts:** `scripts/build-fonts.mjs` self-hosts each face from Fontsource as `dist/css/fonts/<face>.css`.
- **React** (`./react` export, `packages/core/src/react`, plan in `docs/plans/react-components.md`): tsdown build; components import no CSS, and all component CSS is concatenated into `dist/react/styles.css`, plain CSS on `--rt-*` variables only, checked by `check-css-vars.mjs` and `check-react-dist.mjs` (which also holds the browser floor).
- **Three** (`./three` and `./three/support` exports, `packages/core/src/three`): optional three.js building blocks (`RisoMaterial`, the `canRender3D` gate), three as an optional peer dependency; tsdown build, and `check-three-dist.mjs` fails if anything outside `dist/three` imports three or `support.js` imports anything. Finished 3D objects belong to the consuming app (`DESIGN.md` 4.1, 10.1).
- **Playground** (`playground/`, the R3F prototype, not a workspace): lazy 3D on desktop with WebGL only, SVG fallbacks elsewhere. It consumes `RisoMaterial` from the built `./three` export; its Cassette, Reels and scene are example code.
- **`.claude/`:** the `merge-pr` skill (merging and releases, see below), the rules files, and a SessionStart hook, `hooks/sync-dev.mjs`, that brings the local `dev` up to `origin/dev` after a promotion and recovers if a previous run died mid-move.

## Workflow rules

- **Every change except a minor docs fix starts with a GitHub issue and a branch off `dev`** named `<type>/<issue>-<slug>` (e.g. `feat/12-dns-tooltip`). Its PR into `dev` closes the issue (`Closes #12`) and is squash-merged. The PR title becomes the commit subject, so it must be a Conventional Commit; the `pr title` check enforces the format. Minor docs fixes may be pushed straight to `dev`.
- Every new commit is signed, and the `permanent-branches` ruleset requires it on `dev` and `main` (#119): squash merges into `dev` by GitHub, direct pushes by the owner's GPG key. (Commits promoted to `main` by rebase before #46, such as `91fbe7c` and `31e3a2f`, are unsigned and stay that way.)
- **Promotions:** `main` only takes `dev` via a promotion PR merged with a **merge commit**, which GitHub signs, so `dev`'s signed commits and every `feat`/`fix` subject reach `main` unchanged and the release tag points at a Verified commit (owner's decision, 2026-12-08, #46; rebase merges stripped the signatures). Promote only when the owner asks for a release (`docs/plans/react-components.md` open item 15). Afterwards `dev` fast-forwards to `main` (`/merge-pr` does this; no force push). Local clones follow on their own: a SessionStart hook in `.claude/settings.json` runs `.claude/hooks/sync-dev.mjs`, which fast-forwards, resets or rebases the local `dev` and sets `pull.rebase` for the repo. Required checks on main: `core (build, contrast, test)`, `playground (typecheck, build, lint)`, `dependency review`, `promotion guard`. Renaming a CI job means updating the `main-promotion` ruleset.
- **Merging:** Claude merges PRs and cuts releases here without asking (owner's standing approval, 2026-12-08), always through the `merge-pr` skill (`.claude/skills/merge-pr`, or `/merge-pr [n]`). It gates on the checks, waits for both bot reviews, triages each finding (fix on the branch, file a `review-followup` issue, or decline with evidence), previews the release and verifies it afterwards.
  - Codex runs only when a PR opens: comment `@codex review` after pushing, but never again once Codex has passed the PR with a clean review or a 👍, except once per new head on a PR CodeRabbit skips, such as a promotion or a Dependabot PR.
  - CodeRabbit reviews once when a PR opens, configured entirely by `.coderabbit.yaml`; comment `@coderabbitai review` only after a substantial push.
  - **Never merge without a bot review** (owner, #247): each bot that applies has reviewed the PR, and at least one has reviewed the current head. If a bot is out of quota or silent, hold the PR and say why on it. Only the owner can waive this, for a PR they name. The exception is CodeRabbit (owner, 2026-12-15, #288): when it is out of quota, fails or stays silent, Claude's `/code-review high <n> --comment` reviews the PR in its place, as the `merge-pr` skill describes. Codex is still required.
- **Issues** start with a `> **TL;DR:**` line saying in plain words what the issue is (owner, 2026-12-13). Epics are titled `Epic: <name>`, have a milestone of the same name, and hold their work as sub-issues with `blocked by` links; `docs/ROADMAP.md` lists them.
- **Commit subjects must be Conventional Commits.** `.github/workflows/release.yml` derives the semver bump from them on every push to `main`: `!`/`BREAKING CHANGE` gives major, `feat` minor, `fix`/`perf`/`revert` patch, anything else nothing. It only counts commits touching `packages/core` or `tokens`. The version is stamped on the runner; never bump `package.json` by hand.
- End commit messages with `Signed-off-by: Ashutosh Pandey <ashutosh.pandeyhlr007@gmail.com>`.
- riso-tape is public and generic. Before adding a component, check `DESIGN.md` 10.1: it belongs here only if another project could use it unchanged (props in, no fetching, no product names or site copy). Site-specific pages are built in the consuming app (`supreme-enigma` for ashutosh-pandey.com).
- Visual changes start on the design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx, copy in `design/canvas/`), and the owner's opinion comes before any spec, token or code change. The bans per theme (Overprint: no green, pink never carries text, red only for failures; Bands: teal OK, coral failure; Gazette: data inks never carry text or status, gradients on grounds only; all three: a word and a shape on every status, display faces 40px+) and browser-check widths are in `.claude/rules/design.md`. Canvas boards are copied into this public repo, so they carry no personal details. The Gazette (G), data-site (D) and research (E) boards show real-world data: they stay on the private canvas and never go into `design/canvas/`.
