# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

riso-tape is a design system with three themes, built for ashutosh-pandey.com and reusable elsewhere: **Overprint** (the default, a two-colour risograph look: blue and fluorescent pink ink on cool paper), **Bands** (a loud five-colour theme on an Aurora ground, `DESIGN.md` 13) and **Gazette** (for dense civic data: carbon chrome on a spearmint ground, with eight data inks shared by every theme, `DESIGN.md` 14). Each has a dark form (2.2, 13.6, 14.10). **Read `docs/STATUS.md` first**: it holds every decision, the ordered plan and the known issues. Keep it current when work lands or a decision changes. `DESIGN.md` is the spec; section 11 records decisions and defaults.

## Commands

Root (npm workspaces: `packages/*` and `apps/*`):

```
npm ci
npm run build      # tokens, fonts, the React build, then ./three -> packages/core/dist
npm test           # vitest; its global setup rebuilds dist first
npm run check      # typecheck + build + contrast + CSS-var lint + publint/attw + tests (what CI and the release run)
npm run contrast -w @datacrusade1999/riso-tape
npm run lint       # oxlint over the whole repo, after a build (.oxlintrc.json)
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

The local machine is slow, so prefer letting CI run full builds: open the PR into `dev` and read `gh run` output (a branch push alone doesn't start CI).

## Architecture

Per-area rules live in `.claude/rules/` and load when you touch that area's files: `tokens.md` (tokens, core build, contrast gate, fonts), `react.md` (components, CSS checks, tests, Storybook), `playground.md`, `ci.md` (workflows, rulesets, release), `design.md` (visual rules). A rule names the check that enforces it where one is recorded.

- **Tokens:** `tokens/tokens.json` (W3C DTCG, 2025.10 object forms) is the single source. `packages/core/scripts/build.mjs` (Style Dictionary 5) emits `dist/css/tokens.css` (`--rt-*` vars: light in `:root` and `[data-theme="light"]`, dark, Bands and Gazette in `[data-theme="dark"|"bands"|"gazette"]`, dark Bands and Gazette with `[data-scheme="dark"]` beside it), `dist/css/grounds.css` (opt-in grounds, `data-rt-ground="<name>"`), `dist/css/theme.css` (Tailwind v4 `@theme`), `dist/tokens.js` + `.d.ts` and `tokens.json`. A contrast gate (`contrast-pairs.json`) ties the colours to the tables in `DESIGN.md` 2.3, 13.1, 13.6, 14.1, 14.3 and 14.10.
- **Fonts:** `packages/core/scripts/build-fonts.mjs` self-hosts each face from Fontsource as `dist/css/fonts/<face>.css`.
- **React** (`./react` export, `packages/core/src/react`, plan in `docs/plans/react-components.md`): tsdown build; components import no CSS, and all component CSS is concatenated into `dist/react/styles.css`, plain CSS on `--rt-*` variables only, checked by `check-css-vars.mjs` and `check-react-dist.mjs` (which also holds the browser floor).
- **Three** (`./three` and `./three/support` exports, `packages/core/src/three`): optional three.js building blocks (`RisoMaterial`, the `canRender3D` gate), three as an optional peer dependency; tsdown build, and `check-three-dist.mjs` fails if anything outside `dist/three` imports three or `support.js` imports anything. Finished 3D objects belong to the consuming app (`DESIGN.md` 4.1, 10.1).
- **Playground** (`playground/`, not a workspace): the site's **3D showcase**, published at `/showcase/` (#385; on the site, "playground" would mean the code editor). Three pages built from the package's public components, as a consumer would: `index.html` (Overprint: a cassette, and reels that follow the live DNS panel), `bands/index.html` (a cut word, and live numbers as disc piles) and `gazette/index.html` (made-up results). Lazy 3D on desktop with WebGL only, flat versions elsewhere. It consumes the built `./react`, CSS and `./three` exports; its 3D objects and scenes are example code. `npm run measure` rechecks what the 3D costs (`DESIGN.md` 4.1).
- **Site** (`apps/site`, private workspace): the public site, a static Next app: the theme screens, the docs (`docs/`) and the code editor (`play/`, which runs readers' code in the sealed `/sandbox/` page built by `sandbox/build.mjs`; `docs/STATUS.md` lists its safeguards, and `e2e/play.spec.ts` checks them). `scripts/design-rules.mjs` holds the design rules that the editor's tips and `check-css-vars.mjs` share. `npm run build -w apps/site`, then `SITE_DIR=out npm run test:e2e -w apps/site -- --project=chromium`. `next build` rewrites `tsconfig.json`: don't commit that.
- **`.claude/`:** the `merge-pr` skill (merging and releases, see below), the rules files, and a SessionStart hook, `hooks/sync-dev.mjs`, that brings the local `dev` up to `origin/dev` after a promotion and recovers if a previous run died mid-move.

## Workflow rules

- **Every change except a minor docs fix starts with a GitHub issue and a branch off `dev`** named `<type>/<issue>-<slug>` (e.g. `feat/12-dns-tooltip`). Its PR into `dev` closes the issue (`Closes #12`) and is squash-merged. The PR title becomes the commit subject, so it must be a Conventional Commit; the `pr title` check enforces the format. Minor docs fixes may be pushed straight to `dev`.
- Every new commit is signed, and the `permanent-branches` ruleset requires it on `dev` and `main` (#119): squash merges into `dev` by GitHub, direct pushes by the owner's GPG key. (Commits promoted to `main` by rebase before #46, such as `91fbe7c` and `31e3a2f`, are unsigned and stay that way.)
- **Promotions:** `main` only takes `dev` via a promotion PR merged with a **merge commit**, which GitHub signs, so `dev`'s signed commits and every `feat`/`fix` subject reach `main` unchanged and the release tag points at a Verified commit (owner's decision, 2026-12-08, #46; rebase merges stripped the signatures). Promote only when the owner asks for a release (`docs/plans/react-components.md` open item 15). Afterwards `dev` fast-forwards to `main` (`/merge-pr` does this; no force push). Local clones follow on their own: a SessionStart hook in `.claude/settings.json` runs `.claude/hooks/sync-dev.mjs`, which fast-forwards, resets or rebases the local `dev` and sets `pull.rebase` for the repo. Required checks on main: `core (build, contrast, test)`, `playground (typecheck, build, lint)`, `dependency review`, `promotion guard`. Renaming a CI job means updating the `main-promotion` ruleset.
- **Merging:** Claude merges PRs and cuts releases here without asking (owner's standing approval, 2026-12-08), always through the `merge-pr` skill (`.claude/skills/merge-pr`, or `/merge-pr [n]`). It gates on the checks, waits for both bot reviews, triages each finding (fix on the branch, file a `review-followup` issue, or decline with evidence), previews the release and verifies it afterwards.
  - Codex runs only when a PR opens: after a push, comment `@codex review` once CI passes on the head, but never again once Codex has passed the PR with a clean review or a 👍, except once per new head on a PR CodeRabbit skips, such as a promotion or a Dependabot PR.
  - CodeRabbit reviews only when asked (the repo has fewer than 10 stars, so its free plan gives no automatic reviews; owner, 2026-12-17), configured entirely by `.coderabbit.yaml`: comment `@coderabbitai review` once CI passes on a new PR, and again only after a substantial push.
  - **Never merge without a bot review** (owner, #247): each bot that applies has reviewed the PR, and at least one has reviewed the current head. If a bot is out of quota or silent, hold the PR and say why on it. Only the owner can waive this, for a PR they name.
- **Issues** start with a `> **TL;DR:**` line saying in plain words what the issue is (owner, 2026-12-13). Epics are titled `Epic: <name>`, have a milestone of the same name, and hold their work as sub-issues with `blocked by` links; `docs/ROADMAP.md` lists them.
- **Commit subjects must be Conventional Commits.** `.github/workflows/release.yml` derives the semver bump from them on every push to `main`: `!`/`BREAKING CHANGE` gives major, `feat` minor, `fix`/`perf`/`revert` patch, anything else nothing. It only counts commits touching `packages/core` or `tokens`. The version is stamped on the runner; never bump `package.json` by hand.
- End commit messages with `Signed-off-by: Ashutosh Pandey <ashutosh.pandeyhlr007@gmail.com>`.
- riso-tape is public and generic. Before adding a component, check `DESIGN.md` 10.1: it belongs here only if another project could use it unchanged (props in, no fetching, no product names or site copy). Site-specific pages are built in the consuming app (`supreme-enigma` for ashutosh-pandey.com).
- Visual changes start on the design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx, copy in `design/canvas/`), and the owner's opinion comes before any spec, token or code change. The bans per theme (Overprint: no green, pink never carries text, red only for failures (but two opt-in dark backgrounds); Bands: teal OK, coral failure; Gazette: data inks never carry text or status, gradients on grounds only; all three: a word and a shape on every status, display faces 40px+) and browser-check widths are in `.claude/rules/design.md`. Canvas boards are copied into this public repo, so they carry no personal details. Gazette's boards G1 and G5 to G9 are in the copy with the real 2024 election results they were drawn on (owner, 2026-12-23, #274). The data-site (D) and research (E) boards and Gazette's experiments (G2 to G4, G10) stay on the private canvas and never go into `design/canvas/`.
