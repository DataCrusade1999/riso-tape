# Showcase site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make riso-tape's website a showcase built from riso-tape: Overprint at `/`, Bands at `/bands/`, Gazette at `/gazette/`, Storybook moved to `/storybook/`, every page pushing the visitor to install.

**Architecture:** A Next.js App Router app in `apps/site` (static export, `trailingSlash: true`), with one root layout per theme via route groups so `<html data-theme>` is set per route. `scripts/build-site.sh` builds it against the packed release tarball in a temp copy, then assembles `_site/` with Storybook under `storybook/` and the existing playground, `type/` and `grounds/` pages. Vercel serves `_site/` as today.

**Tech Stack:** Next.js 16 (static export), React 19, `@datacrusade1999/riso-tape` public exports only, Vitest + Testing Library (jsdom) for components, a Node check script for the assembled `_site/`.

**Spec:** `docs/superpowers/specs/2026-12-20-showcase-site-design.md`

## Global Constraints

- One theme per page: `/` Overprint (no `data-theme`, the default), `/bands/` `data-theme="bands"`, `/gazette/` `data-theme="gazette"`.
- `apps/site` imports only `@datacrusade1999/riso-tape`, `/react`, `/react/styles.css`, `/css/*` exports; never a relative path into `packages/`.
- Site CSS is layout glue on `--rt-*` variables only; no colour literals.
- Fake data only; no real people, parties, places or results; placeholders like "Your Name", `example.com`.
- Design rules in `.claude/rules/design.md`: pink never carries text (Overprint), a word and a shape on every status, display faces 40px and up, reduced-motion form for every animation.
- Layout checked at 1120, 1440, 1920 and 390 px.
- `/playground/`, `/type/`, `/grounds/` keep working.
- Every task lands through an issue, a branch off `dev` and a PR; commits end with the Signed-off-by line. Heavy builds run in CI, not locally.
- The hero and screens (Tasks 3 to 5) start only after the owner's opinion on the canvas board (Task 1).

## Review Focus

- A visitor with an old Storybook link (`/?path=/docs/button--docs`, `/iframe.html?id=...`) lands on the same story under `/storybook/`. Test: Task 2, `vercel.json` redirect test.
- A visitor opening `/` with no query sees the showcase, not a redirect to Storybook. Test: Task 2, redirect test asserts no rule matches a bare `/`.
- A phone at 390px sees no horizontal scroll and the theme tabs wrap. Test: Task 3, Playwright check at 390px.
- A visitor with reduced motion sees no animation in the hero or screens. Test: Task 3, Playwright with `reducedMotion: "reduce"` asserts no running animations.
- The copy buttons work without clipboard permission (fall back to selecting the text). Test: riso-tape's `CopyButton` tests (#306); Task 3 checks the install `CodeBlock` renders a copy button.

---

### Task 1: Canvas board for the showcase pages

**Files:** none in the repo; a board on the design canvas https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx (Overprint page), with Bands and Gazette twins on their theme pages.

- [ ] **Step 1:** Add one board per route following the spec's "Every showcase page" order (header with theme tabs, cassette hero with install command, the theme's screen with "See the code", getting started, footer), drawn from the published components only, on fake data.
- [ ] **Step 2:** Tell the owner the board is up and wait for their opinion. Record changes they ask for in the spec before Task 3.
- [ ] **Step 3:** Copy the Overprint and Bands boards into `design/canvas/` (the Gazette board stays private if it shows anything real; with made-up data only it may be copied). Commit with the spec on the Task 2 branch.

### Task 2: Site skeleton, build, Storybook at `/storybook/`

**Files:**
- Create: `apps/site/package.json` (name `riso-tape-site`, private; deps `next`, `react`, `react-dom`, `@datacrusade1999/riso-tape`), `apps/site/next.config.mjs` (`output: "export"`, `trailingSlash: true`), `apps/site/tsconfig.json`
- Create: `apps/site/app/(overprint)/layout.tsx`, `apps/site/app/(overprint)/page.tsx`, `apps/site/app/(bands)/bands/layout.tsx`, `.../bands/page.tsx`, `apps/site/app/(gazette)/gazette/layout.tsx`, `.../gazette/page.tsx` (placeholder pages: a `Page` with the theme's name), `apps/site/app/not-found.tsx`
- Create: `apps/site/lib/theme-layout.tsx`
- Create: `scripts/build-site-app.mjs`, `scripts/check-site.mjs`, `apps/site/vitest.config.mts` (node environment by default; component tests opt into jsdom with `// @vitest-environment jsdom`), `apps/site/test/redirects.test.mjs`, `apps/site/test/check-site.test.mjs`
- Modify: `scripts/build-site.sh`, `vercel.json`, `site/` (delete `site/404.html`; Next's `not-found` replaces it)

**Interfaces:**
- Produces: `ThemeLayout({ theme, children }: { theme: "overprint" | "bands" | "gazette"; children: ReactNode })` in `apps/site/lib/theme-layout.tsx`, rendering `<html lang="en" data-theme={theme === "overprint" ? undefined : theme}>` with the stylesheets imported once (fonts, `css/tokens.css`, `css/grounds.css`, `react/styles.css`). Each route group's `layout.tsx` is `ThemeLayout` with its theme.
- Produces: `node scripts/build-site-app.mjs <tarball> <outDir>`: copies `apps/site` to a temp dir (skip `node_modules`, `.next`, `out`), `npm install` there, then `npm install <tarball>`, `next build`, copies `out/` to `<outDir>`.
- Produces: `node scripts/check-site.mjs <siteDir>`: exits 1 with a message per missing item.

- [ ] **Step 1: Write the failing redirect test** (`apps/site/test/redirects.test.mjs`), reading `vercel.json`:
  - a rule with `source: "/"` and a `has: [{ type: "query", key: "path" }]` redirects to `/storybook/` (query kept);
  - `/iframe.html` and `/index.json` redirect to `/storybook/iframe.html` and `/storybook/index.json`;
  - no rule matches `/` without a `has`, nor `/type/`, `/grounds/`, `/playground/`, `/bands/`, `/gazette/`.
- [ ] **Step 2: Write the failing site check test** (`apps/site/test/check-site.test.mjs`): build a fake `_site` tree in a temp dir and assert `check-site.mjs` passes when it has `index.html` (no `data-theme`), `bands/index.html` (`data-theme="bands"`), `gazette/index.html` (`data-theme="gazette"`), `storybook/index.html`, `storybook/iframe.html`, `playground/index.html`, `type/index.html`, `grounds/index.html`, `tokens.css`, `grounds.css`; and fails naming each missing one.
- [ ] **Step 3:** Run `cd apps/site && npx vitest run test/`; expect both to FAIL.
- [ ] **Step 4:** Implement the redirects in `vercel.json` and `scripts/check-site.mjs`.
- [ ] **Step 5:** Run the tests again; expect PASS.
- [ ] **Step 6:** Create the Next app (placeholder pages per route) and `scripts/build-site-app.mjs`. Change `scripts/build-site.sh`: after `npm run build`, `npm pack -w packages/core --pack-destination` a temp dir, `node scripts/build-site-app.mjs <tgz> _site`, then copy `site/type`, `site/grounds`, `site/site.css`, `tokens.css`, `grounds.css`, Storybook's `storybook-static/` into `_site/storybook/` (Storybook's static output uses relative paths, so no base flag), the playground into `_site/playground/`, and finally `node scripts/check-site.mjs _site`.
- [ ] **Step 7:** Commit, open the PR, and let CI and the Vercel preview build it (local machine is slow). Verify on the preview: `/` shows the placeholder, `/bands/` and `/gazette/` carry their `data-theme`, `/storybook/` loads Storybook, `/?path=/docs/button--docs` lands on that story, `/playground/`, `/type/`, `/grounds/` load.
- [ ] **Step 8:** Merge through `/merge-pr`.

### Task 3: Shared chrome: header, hero, getting started, footer

**Files:**
- Create: `apps/site/components/site-chrome.tsx`, `apps/site/components/getting-started.tsx`, `apps/site/components/site-chrome.css`
- Create: `apps/site/components/*.test.tsx` (jsdom), `apps/site/e2e/site.spec.ts` (Playwright against `_site` served statically, run in CI)
- Modify: the three route pages to use the chrome

**Interfaces:**
- Consumes: `ThemeLayout` (Task 2).
- Produces: `SiteChrome({ theme, children }: { theme: Theme; children: ReactNode })`, built on riso-tape's `SiteHeader`, `Footer`, `Page`, `Section`, `Cassette`: header in two groups set apart by a dotted rule (canvas W1/W1m, owner 2026-12-20): a "Theme" label and a segmented group of tabs `Overprint` → `/`, `Bands` → `/bands/`, `Gazette` → `/gazette/` (the current one filled, with a tick and `aria-current="page"`, so it is marked by more than colour; built in the site on `--rt-*` variables until SegmentedControl #270 ships), then plain links `Docs` → `https://github.com/DataCrusade1999/riso-tape#use-it-today`, `Storybook` → `/storybook/`, `GitHub` → `https://github.com/DataCrusade1999/riso-tape`; at 390px the header stacks (wordmark, full-width tab group, link row) and there is no phone bottom bar; hero with `Cassette` (each theme's default colouring, #304) and the install command as a caption-less `CodeBlock` (#306); `children` (the screen); `GettingStarted`; footer with the package version from `@datacrusade1999/riso-tape/package.json` and "MIT".
- Produces: `GettingStarted({ theme }: { theme: Theme })`: three steps (install, CSS imports in the README's order, a `Button` example), each a `CodeBlock` with a caption plus, for Bands and Gazette, the `data-theme` line.

- [ ] **Step 1: Failing tests:** `SiteChrome` marks the current tab with `aria-current="page"` and only that one; the hero's install `CodeBlock` shows `npm install @datacrusade1999/riso-tape` and a copy button; the tab group is a separate labelled group from the Docs, Storybook and GitHub links; `GettingStarted theme="bands"` shows `data-theme="bands"`, `theme="overprint"` shows no `data-theme` line; axe has no violations for each (`expectNoA11yViolations` pattern from `packages/core/test/react/axe.ts`, copied or reimplemented in the site, not imported across packages).
- [ ] **Step 2:** Run `npx vitest run` in `apps/site`; expect FAIL.
- [ ] **Step 3:** Implement the two components.
- [ ] **Step 4:** Run the tests; expect PASS.
- [ ] **Step 5: Playwright checks** (`apps/site/e2e/site.spec.ts`, against `_site`): at 390px no horizontal scroll on `/`, `/bands/`, `/gazette/` (`document.documentElement.scrollWidth <= 390`) and the tabs wrap; with `reducedMotion: "reduce"`, `document.getAnimations().filter(a => a.playState === "running").length === 0` after load. Wire the spec into CI next to the Storybook story checks.
- [ ] **Step 6:** Commit, PR, check the Vercel preview at 1120, 1440, 1920 and 390 px against the approved board, merge through `/merge-pr`.

### Task 4: Overprint screen at `/`

**Files:**
- Create: `apps/site/screens/overprint-dashboard.tsx`, `apps/site/screens/screen-code.tsx`, tests beside them
- Modify: `apps/site/app/(overprint)/page.tsx`, `apps/site/next.config.mjs` (asset rule so `?raw` imports return the source string)

**Interfaces:**
- Consumes: `SiteChrome` (Task 3).
- Produces: `ScreenCode({ source }: { source: string })`: a "See the code" disclosure (`<details>`), the source in a `CodeBlock` captioned with the file name (its copy button copies the source). Each screen page imports its screen's own file as raw text and passes it, so the code shown is the code running.
- Produces: `OverprintDashboard()`: a service dashboard on fake data with `StatusBadge`/`LiveStatusBadge`, `LiveChart`, `LiveLog`, `Panel`, `Grid`.

- [ ] **Step 1: Failing tests:** `OverprintDashboard` renders at least one status with both a word and a shape (the badge's text and its shape element); `ScreenCode` is closed by default and shows the given source when opened; the `/` page's code block contains `from "@datacrusade1999/riso-tape/react"`.
- [ ] **Step 2:** Run; expect FAIL. **Step 3:** Implement. **Step 4:** Run; expect PASS.
- [ ] **Step 5:** Commit, PR, preview check at the four widths, merge.

### Task 5: Bands screen at `/bands/` and Gazette screen at `/gazette/`

**Files:**
- Create: `apps/site/screens/bands-launch.tsx`, `apps/site/screens/gazette-results.tsx`, tests beside them
- Modify: the two route pages

**Interfaces:**
- Consumes: `SiteChrome`, `ScreenCode` (Tasks 3, 4).
- Produces: `BandsLaunch()`: a launch or sign-up page on the Aurora ground (`data-rt-ground="aurora"`, panels with `data-rt-ground-label`), `CallToAction` with its sticker, `Panel`.
- Produces: `GazetteResults()`: a results page on made-up data with `Legend`, `Swatch`, `PatternDefs`, `Table`, `LiveChart`; every series has a word. No share bar until #268 ships `ShareBar`.

- [ ] **Step 1: Failing tests:** `BandsLaunch` renders a section with `data-rt-ground="aurora"` and a `CallToAction`; `GazetteResults` renders a legend entry with a text label for every series in its chart data; neither screen's text contains any name from a deny-list of real Indian party names kept in the test (at minimum BJP, INC, Congress, AAP, TMC, DMK, SP, BSP).
- [ ] **Step 2:** Run; expect FAIL. **Step 3:** Implement. **Step 4:** Run; expect PASS.
- [ ] **Step 5:** Commit, PR, preview check at the four widths, merge.

### Task 6: Docs follow-up

**Files:** Modify `docs/STATUS.md` (public site paragraph: the showcase at `/`, `/bands/`, `/gazette/`, Storybook at `/storybook/`), `README.md` and `packages/core/README.md` docs links if they point at the root for Storybook; update issues #175 (showcase-first order, phase 5 done in this form) and #106's successor note.

- [ ] **Step 1:** Make the edits; run `npx markdownlint` only if the repo has it configured, otherwise skip.
- [ ] **Step 2:** Commit (`docs:`), PR, merge.
