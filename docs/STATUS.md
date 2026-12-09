# Status and handoff

Last updated 2026-12-09. Read this first when picking the work up again, then run `git status` and `git log`. Work happens on issue branches off `dev` (the default branch); `main` only takes `dev` through a PR. Anything committed is done; the lists below say what was planned around it.

## What riso-tape is

The design system for ashutosh-pandey.com (repo `DataCrusade1999/supreme-enigma`, local `E:\Personal\looper`), built so it can be reused in other projects. It looks like a two-colour risograph print on cassette-label stock. The full system is in `DESIGN.md`; tokens are in `tokens/tokens.json`.

## Where things are

| Thing | Location |
|---|---|
| Design canvas: directions A to E, B1 to B7, B5L live DNS, and the rejected current site | https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx (source); a versioned copy in `design/canvas/` |
| Spec | `DESIGN.md` (section 11 has every decision and the defaults for the smaller questions) |
| Accessibility standard: per-component checklist, checks, manual pass | `docs/accessibility.md` |
| Tokens | `tokens/tokens.json` (W3C DTCG; the count is in `README.md` and `DESIGN.md` 9, checked by the build tests) |
| React Three Fiber prototype (hero cassette, live reels) | `playground/` (`npm install`, then `npm run dev`) |
| Core package (token build now, React components next) | `packages/core/` |
| Roadmap: milestones, epics and the project board (every planned item below is an issue) | `docs/ROADMAP.md`, https://github.com/users/DataCrusade1999/projects/5 |
| Repo security settings and contribution files | `SECURITY.md`, `.github/` (see "Repository settings" below) |

## Decisions made

Design review loop (owner, 2026-12-08): visual changes are drawn on the design canvas first, as a new or changed board, and the owner gives an opinion there before the spec, tokens or code change. The repo copy in `design/canvas/` is refreshed in the same PR as the change that follows.

Decision record (owner, 2026-12-09, #110): this section stays the record of decisions; no ADRs. Per-area working rules live in path-scoped `.claude/rules/` files (#148), and rules that can be checked become checks (#149, #150).

Scope and audience (owner, 2026-12-08):
- riso-tape is public: anyone may use it, and ashutosh-pandey.com is only its first consumer. A component belongs here only if a second project could use it unchanged; everything comes in through props, and nothing fetches data or names a product. Site-specific pages and compositions live in the consuming app (`supreme-enigma` for the site). Full rule in `DESIGN.md` 10.1.
- Site-specific screens (the DNS, live panel, the cassette hero, the tools grid and other pages from ashutosh-pandey.com) stay in this repo as showcase examples on fake data, built only from the public components; they are never published to npm (`DESIGN.md` 10.1).
- Outside users ask questions and report bugs in GitHub Discussions (on since 2026-12-08, with a Q&A category). Issues and PRs stay owner-only; a confirmed report becomes an issue.
- Promotions from `dev` to `main` (and so releases) happen when the owner asks for one; batch 1 is no longer a gate (owner, 2026-12-09, replacing the hold recorded earlier that day). v0.3.0 shipped on that basis with an empty `./react` export (`dist/react/index.js` is 0 bytes until components land). Releases stay 0.x while the components settle; 1.0 comes once batch 1 and the rest (items 5 and 6) have shipped and their props have held.

Design direction and identity:
- Direction B ("Side A, side B", riso cassette J-card) won over A (mixing desk), C (ledger), D (blueprint) and E (windows). The owner loves B6, the 3D cassette.
- The site must not define the owner by one tool such as BGM Looper. The owner is a QA engineer growing into DevOps; the site only hints at DevOps (the small dev, stage, main credit), it is not DevOps-heavy.
- Rejected and banned: the shipped look (cream paper, teal, Instrument Serif and IBM Plex, a masthead over a 2px rule with hairline rows), the generic September system, near-black ground with one accent, Inter, Space Grotesk, JetBrains Mono, tracked all-caps labels, middle-dot meta strings, '->' appended to links, fake numbering, gradient washes, emoji, waveform as hero, the generic shadcn look.

Colour:
- Federal Blue `#0078BF` and Fluorescent Pink `#FF48B0` on cool paper `#f1f2ee`. Multiply overprint, dither dots, misregistration.
- Text in navy `#1d2340` or deep blue `#00558a`. Blue text only at 24px or 18.67px bold and up. Pink never carries text.
- Red `#F56A76` with navy text is for failures (Down, Stale banner, errors) and destructive actions. Down is red, not pink (the canvas boards still draw it pink).
- Ink pair stays blue and pink (B3 showed alternatives: green and orange, purple and yellow, red and blue).
- Dark theme (Night stock, ground `#0C2269`) is specified but not shipped until it is drawn on a canvas board and reviewed.
- Grounds (2026-12-08, boards B9a–c, `DESIGN.md` 2.11): cool paper stays riso-tape's own default ground. Every other explored ground ships as an opt-in option a site picks per section through `css/grounds.css` (`data-rt-ground`): sunk, blue and pink washes, sky, pink, blue, overprint, and the fine blue, pink, double and coarse reversed screens. Sites can also bring their own flat ground (`custom-light`, `custom-dark`). Section rhythm (B9b) is a documented pattern, not a requirement. The owner's principle: a design system offers every option that passes its rules and lets the user choose; it does not narrow them to one.

Type ("mixed", faces chosen by role):
- Bricolage Grotesque for all text and UI.
- Grenze Gotisch for the name. Sixtyfour for numbers and readouts.
- Other B7 faces per use case, from the context map in `DESIGN.md` 2.6 (Shrikhand, Tilt Warp, Tilt Prism, Climate Crisis, Danfo, Bungee Shade, Jacquard 24, Rubik Distressed). Rubik Wet Paint and Kablammo are opt-in and decorative only, off on phones.
- Display faces only at 40px and up, never for body, buttons, tables or labels.

Layout:
- Use the full screen width; no empty space, but keep sensible margins and never sacrifice quality.
- Fluid page margin, 12-column grid, breakpoints 400, 600, 900, 1120, 1280, 1440, 1680, 1920, content ceiling 2200px on ultra-wide only.
- Prose held to a 60 to 68ch column inside the grid, with a related column beside it on large screens.
- Lists of equal items wrap and stretch so the last row has no hole.
- No list numbering anywhere (index column only for lists with a real order). Page transitions are cuts.
- Phones: single column, bottom bar (Projects, Blog, Tools, Resume, Search), bottom-sheet command bar with the input at the bottom, 48px targets, summary first on dashboards.

3D and motion:
- three.js through React Three Fiber, used freely on desktop: hero cassette, reels as loaders, a small object per tool card on hover, live-data reels on dashboards, the dev, stage, main pipeline as tape between three cassettes.
- One shared WebGL canvas per page with drei `View`; register only the three classes used (`createRoot` + `extend`, not `<Canvas>`).
- Phones and touch tablets never load WebGL; they get static riso SVG drawings. Reduced motion renders one still frame. Rendering pauses in a hidden tab. DPR capped at 1.5.
- The 3D layer ships as a separate optional package, `@datacrusade1999/riso-tape-3d`. Lazy chunk budget 200 kB gzip (playground measures 199 kB; the floor is three's WebGLRenderer).
- Dashboards feel live: streaming bars, a log that slides in, ticking counters, a pulsing heartbeat, reels that spin with the data. 500ms tick on desktop, 1000ms on phones.

Components and tooling:
- shadcn approach only as invisible Radix plumbing. No Chakra.
- Components ship in `packages/core` under the `./react` export, styled with plain CSS on the token CSS variables, so consumers do not need Tailwind or a CSS-in-JS runtime.
- Storybook is the reference app.
- Tests: Vitest, Testing Library, axe.
- Figma is optional, not needed.
- License MIT. Repo public.

## Planned work, in order

1. **DONE (dc2fce0)** Playground full-width layout. Re-laid to `DESIGN.md` 2.10; being verified at 1120, 1440, 1920, 2560 and 390 px (60% fill rule, no horizontal scroll, prose measure, 3D views matching their slots). Push `playground/` and `.gitignore` once verified. Screenshots go to `../.shots/` (outside the repo, ignored).
2. **DONE (2026-12-08)** "DNS, live" panel analytics in the playground (`playground/src/DnsPanel.tsx`, `sim.ts`): counter strip with heartbeat and status badge first, then the streaming chart (blocked share as pink overprint, keyboard readout, table view) and the live log 7:5 from 1120px (stacked below), then top blocked domains with gauges and per-device and per-query-type dot-matrix bars. Stale banner after 10s paused. Checked in a browser at 1120, 1440, 1920 and 390 px: no horizontal scroll, phone shows 24 bars and 8 two-line rows with the reels hidden. Not done from DESIGN.md 3.14 to 3.16: the log's pause-while-reading bar, digit roll on counters, the Radix Tooltip on bars.
3. **DONE (deba068)** `packages/core` token build. Decided: `theme.css` replaces Tailwind's colour, font, shadow, easing, radius and breakpoint scales (no prefix). Since 0.2.0 (#58) it leaves Tailwind's spacing scale alone, so `p-4` stays 16px. Style Dictionary v4 producing `dist/css/tokens.css` (light in `:root`, dark in `[data-theme="dark"]`), `dist/css/theme.css` (Tailwind v4 `@theme`, referencing the variables), `dist/tokens.js` with types, and `dist/tokens.json`. A contrast script checks every pair in `DESIGN.md` 2.3 from the built values. Vitest tests. Root `package.json` with npm workspaces (`packages/*`; playground stays standalone). Rerun build, tests and contrast check, then push. If a spec colour pair fails, decide the fix; never lower the threshold.
4. **DONE (2026-12-09, #68)** React component plan: `docs/plans/react-components.md`. Reviewed adversarially (2026-12-07, Storybook as the reference app) and reconciled with the shipped token build (`--rt-*` names, `@layer riso-tape`, grounds, fonts per 6a, Vitest 5, React steps in `check`). Owner's calls on it (2026-12-09): the grounds proposal stands (open item 14), and `dev` is not promoted to `main` until it holds something major, at the least STATUS batch 1, so no partial `./react` ships (open item 15). Batches 2, 4, 6 and 8 wait for their canvas boards (item 8).
5. **React components, batch 1** (batch 0 done 2026-12-09: the `./react` build and checks in #71, the Storybook 11 shell in `apps/storybook` and the roles audit in #75; release-install hardening is #76, needed before the first promotion)**:** layout primitives (Page, Grid, Measure, wrap-and-stretch List), Button (primary, secondary, ghost, danger, loading), TextField and TextArea, StatusBadge (Live, Paused, Down, Stale, Cached), LiveLog. Each with Storybook stories, tests and axe checks.
6. **React components, the rest** (each must pass `DESIGN.md` 10.1: props in, no fetching, no site copy): Link, Checkbox, RadioGroup, Switch, Select (Radix on desktop, native on phones), Chip and Tag, ToolCard, Tracklist, Toast (working to done, undo), Dialog and ConfirmDialog (typed confirmation), CommandBar (palette on desktop, bottom sheet on phones), Table (stacked records on phones), LiveChart, Counter and Readout, Heartbeat, Skeleton (dither shimmer), ProgressBar, Tooltip, EmptyState and ErrorState, SiteHeader, BottomBar, Footer, the 2D SVG Cassette.
6a. **DONE (2026-12-09, #105)** Ship the faces: `css/fonts/<face>.css` per face in the core package, self-hosted woff2 from Fontsource (OFL-1.1), Latin and Latin Extended only, `font-display: swap`; Bricolage carries opsz/wdth/wght, Sixtyfour BLED/SCAN, Climate Crisis YEAR, Tilt Warp XROT/YROT, Grenze Gotisch wght, the rest are static. Storybook and the playground load them instead of Google Fonts. Glyph coverage (`DESIGN.md` 2.6 rule 8) checked on 2026-12-09: every face's Latin file has A–Z, a–z, 0–9, colon, percent, full stop, comma, hyphen and space.
7. **`packages/3d`** (`@datacrusade1999/riso-tape-3d`): move the playground's Root, View setup, RisoMaterial, Cassette and Reels into a package once the 2D cassette exists. Text in 3D follows the mixed type map: canvas-texture labels take their face from the font tokens by role (Grenze Gotisch for the identity label, Jacquard 24 for pixel labels, Shrikhand for side labels, Tilt Prism for extruded titles), are drawn only after `document.fonts.load` resolves for that face, and keep the face's minimum size in texture pixels. Add the tool-card objects and the pipeline cassettes.
8. **Canvas boards still to draw:** switch, select list, error toast and dark theme (ghost and danger buttons, Cached and the red Down agreed on B10 and B11, 2026-12-09). The proposed display-face minimums need one board per face to confirm.
9. **DONE (2026-12-08)** CI, releases and security audit in GitHub Actions; see "Branches, CI and releases" below.
10. **Publish** both packages to npm under `@datacrusade1999`. The npm account exists (2026-12-08, 2FA with a security key). **v0.1.1 was published by hand on 2026-12-08** (the signed release tarball, by the owner; npm's 2FA needs a security key in an interactive terminal). The trusted publisher is set up on npmjs.com (repo `DataCrusade1999/riso-tape`, workflow `release.yml`, environment `npm`, which only deploys from `main`) with **stage publish only**, npm's recommended setting (owner's decision, 2026-12-08, #52): `release.yml` runs `npm stage publish` through OIDC (no token, automatic provenance), and a version goes live only after the owner approves it with their security key (npmjs.com, or `npm stage list` / `npm stage approve <id>`). Package publishing access requires 2FA and disallows bypass tokens. The trusted publisher is active: its first use staged v0.2.0 on 2026-12-08, which the owner approved. The `0.0.0-stage` test version is deprecated.
10a. **Make it usable by others:** a README usage guide (install, CSS imports, Tailwind setup, fonts, theming, one component example) once the first components ship; Storybook built in CI and published to GitHub Pages on each release, as the public docs, with an "Examples" section for the site-shaped screens; the playground deployed as the live showcase (`pages.yml`, issue #13), a type specimen at `/type/` showing the spooky and funky faces by role (issue #17), rebuilt from the components once batch 1 lands so it uses the system the way a consumer would; a short "Questions and bugs" pointer to Discussions in the README.
11. **Bring riso-tape into ashutosh-pandey.com** through an issue and a PR in `supreme-enigma`, following that repo's dev, stage, main flow. The site's pages are assembled there from riso-tape's components, per `DESIGN.md` 10.1:
    - replace `web/app/globals.css` tokens and the fonts in `web/app/layout.tsx` (next/font for Bricolage, Grenze Gotisch, Sixtyfour);
    - update `web/lib/portfolio-tokens.test.ts`;
    - rebuild the home page (hero cassette, tools grid from `web/lib/route-gate.ts`, writing, a small dev, stage, main hint), tool pages (DNS, VPN, News Desk, Money Planner, BGM Looper) and the blog;
    - Chromatic visual regression will flag every page, which is expected;
    - the real DNS page reads the VM's report; replace the "[N] seconds" placeholder with the real interval.

## Open details and known issues

- Playground: tilt and hover react only over the cassette, not the whole page (a drei `View` limit). Checked in Chromium on 2026-12-09 (#120): the no-WebGL and failed-context fallbacks, the hidden-tab pause (no draws while hidden) and live resizes at 1120, 1440 and 1920 px; 390 px gets the SVG fallbacks only. A failed context logs three's "Error creating WebGL context" a few times before the fallback, which is expected.
- Layout spec values (track minimums, the 6/6 to 7/5 switch points, tracklist name size, chart height cap) are calculated, not measured; check them in the playground. A blog post with no notes or figures can leave the side column thin at 1680px and up. Long tool names at the 40px floor may wrap. A lone last row stretches to full width.
- Placeholders in copy: [POST TITLE], [DATE], [YEAR], "[N] seconds".
- The B3 ink-pair tweak and the B6 display tweak rely on the canvas runtime's `this.props`; if they don't switch, that is why.
- Workflow scripts used to make the boards and the spec are saved under `C:\Users\ashut\.claude\projects\E--Personal-looper\7518b1d5-eafa-4c21-a4f0-00fc344b794b\workflows\scripts\` and can be rerun.

## Branches, CI and releases

Set up 2026-12-08, modelled on looper (`E:\Personal\looper\.github\workflows`). The local machine is slow, so the heavy work runs in Actions.

- **Branches (owner's rules, 2026-12-08):** every change except a minor docs fix gets a GitHub issue and a branch off `dev` (`<type>/<issue>-<slug>`). It goes back into `dev` by a PR that closes the issue and is squash-merged; the PR title, a Conventional Commit, becomes the commit subject. Minor docs fixes go straight to `dev`. Since #46, `dev` takes only squash merges and direct pushes, and `main` takes `dev` only through a GitHub-signed merge commit; rebase merging is off for the repo and neither branch has a linear-history rule.
- **Promotion:** a PR from `dev` into `main`, merged with a **merge commit** (since 2026-12-08, #46; before that by rebase). GitHub signs the merge commit, and `dev`'s commits arrive unchanged and signed, so the release tag points at a Verified commit, as on looper; the rebase merge used to re-create every commit unsigned. Each `feat`/`fix` subject still reaches `main` for the release (`release.yml` reads commits with `--no-merges`). Then `dev` fast-forwards to `main`; no force push. Local `dev` follows automatically: a SessionStart hook (`.claude/hooks/sync-dev.mjs`, scoped to this repo) fast-forwards, resets or rebases it, and `pull.rebase` is set so a manual `git pull` does the same. `/merge-pr` (`.claude/skills/merge-pr`) does all of this. Ruleset `main-promotion`: PR required, 0 approvals, merge commits only, required checks `core (build, contrast, test)`, `playground (typecheck, build, lint)`, `dependency review` and `promotion guard`, no bypass.
- **`ci.yml`:** on pushes and PRs to `dev` and `main`: `npm run check` for core, and the playground's `tsc` + Vite build + oxlint. On PRs: dependency review (fails at high and up; style-dictionary's bundled glob has open moderate advisories with no fix) the promotion guard (PRs into main must come from `dev`) and the PR title check (PRs into `dev` need a Conventional Commit title).
- **`release.yml`:** fully automatic semver on every push to `main`. The bump comes from Conventional Commit subjects since the last `v*` tag: `type!:` or `BREAKING CHANGE:` gives major, `feat` minor, `fix`/`perf`/`revert` patch; any other type releases nothing. Only commits touching `packages/core` or `tokens` count, so playground and docs work never cuts a version. The first release takes `packages/core/package.json`'s version (0.1.0). The version is stamped on the runner and never committed. The GitHub Release carries the `npm pack` tarball, a Sigstore build-provenance attestation and the bundle as `.sigstore.json`, with notes grouped from the commits. Releases are **immutable** (repo setting, 2026-12-08, #32, as on looper): the workflow creates a draft, uploads the assets, then publishes, after which the tag and assets are locked and GitHub signs a release attestation (`gh release verify`, `gh release verify-asset`). `v0.1.0` predates the setting and stays mutable. There is no CHANGELOG.md file; the release notes take its place. **So commit subjects must follow Conventional Commits.**
- **`pages.yml`:** one GitHub Pages site with two parts: the docs at the root (for now the landing page in `site/`, styled only with the built `tokens.css`; Storybook replaces it) and the playground under `/playground/` (built with a relative base, `./`). Deploys on pushes to `main` that touch `site/`, `playground/`, `packages/core/` or `tokens/` (or by hand). The `github-pages` environment allows only `main`. Served at the root of <https://ashutosh-pandey.is-a.dev/>: riso-tape's Pages site carries that custom domain (#34, 2026-12-08), with HTTPS enforced. The is-a.dev record is a CNAME to `datacrusade1999.github.io`; the old portfolio repo that used to claim the domain (`datacrusade1999.github.io`) had its custom domain removed and is archived (GitHub refuses to turn off Pages on a `<user>.github.io` repo, so the old site still serves at `datacrusade1999.github.io`; unpublish it in that repo's Pages settings if wanted). Other project sites, such as `Python`, now live under `datacrusade1999.github.io/`. Subdomains such as `design.ashutosh-pandey.is-a.dev` need a PR to `is-a-dev/register`, which the owner opens by hand (that project refuses AI-made PRs).
- **`scorecard.yml`:** OpenSSF Scorecard on pushes to `dev` and weekly, results in Security > Code scanning and on the OpenSSF API.
- **Bot reviews (2026-12-08):** Codex and CodeRabbit review PRs into `dev`. `.coderabbit.yaml` is CodeRabbit's whole configuration: no `inheritance`, so the web app's settings are ignored (owner's call). It uses the `quiet` profile (inline threads only for Critical and Major), reviews each PR once when it opens (`auto_incremental_review: false`), skips Dependabot, trims the walkthrough, turns off pre-merge checks, finishing touches and auto-approvals, ignores `design/canvas/**`, and reads `DESIGN.md` as a guideline next to `CLAUDE.md`. Our triage in `/merge-pr`, not a bot's severity label, decides what blocks a merge; anything else real becomes a `review-followup` issue.
- **CodeQL:** GitHub's default setup (no workflow file), as on looper; enabled 2026-12-08.
- **`pr-gate.yml` (workflow "Gate"):** closes any PR not opened by DataCrusade1999 or dependabot[bot], and any issue not opened by DataCrusade1999 (backstop to the repo settings below; both halves run from `dev`, the default branch). PRs are swept every 15 minutes on a schedule (#60): GitHub's default event policy blocks `pull_request_target` in public repos since 2026-12-02, so the old per-PR trigger never started.

## Repository settings

Copied from `supreme-enigma` on 2026-12-07:
- Secret scanning and push protection on. Dependabot alerts and security updates on. Private vulnerability reporting on (`SECURITY.md`).
- Actions: only GitHub-owned actions allowed, SHA pinning required, workflow token read-only, approval required before workflows run for every outside contributor's PR. (Unlike `supreme-enigma`, Actions cannot approve PR reviews here; nothing needs it.)
- Rulesets: `permanent-branches` (no deletion or force-push on `main` and `dev`; no linear-history rule since #46, so `dev` can fast-forward to `main`'s merge commits) and `release-tags` (`v*` tags cannot be moved or deleted), both with a repository-admin bypass.
- Added 2026-12-08: PR creation limited to collaborators (`pull_request_creation_policy: collaborators_only`, permanent, unlike an interaction limit); issue creation limited to collaborators in Settings > General > Features > Issues (UI only; the REST API ignores the field); Dependabot malware alerts on; merged branches auto-deleted (`dev` and `main` are protected from deletion); `main-promotion` also blocks a promotion while CodeQL has open high-or-higher security alerts or error-level alerts. AI scans and agentic autofix stay off because they consume AI credits. Signed commits required on `dev` and `main` since 2026-12-09 (#119: `required_signatures` in `permanent-branches`; it checks only commits a push adds, so the unsigned commits from before #46 stay). GitHub signs squash merges, promotion merge commits and Dependabot's commits; a squash merge into `dev` went through under the rule (#119's own PR), and the first promotion afterwards is the check for `main`. `ossf/*` added to the allowed actions; `dev` added to `permanent-branches`; Dependabot targets `dev`. The collaborators-only setting does not stop Dependabot: a manual "Check for updates" on 2026-12-09 opened #146 (jsdom), with a Verified commit.
- Dependabot alerts: the 2 critical and 2 high were fixed on 2026-12-08 (style-dictionary 5.8, vitest 5.1). 4 moderate remain (glob, minimatch), bundled by style-dictionary with no fixed release; Dependabot's security update for them fails for that reason.
- Sign-off required on web commits. Wiki off. Projects on since 2026-12-09 for the roadmap board. Discussions on (see Decisions made). Blank issues off; bug, feature and chore templates; PR template; monthly grouped Dependabot updates for npm (root and `playground/`) and GitHub Actions.
