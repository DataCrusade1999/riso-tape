# Showcase site: riso-tape's website as its own showcase

Date: 2026-12-20. Owner decisions marked **(owner)**; everything else is Claude's call and can be corrected. Parent issue: #175 (its decisions of 2026-12-10 stand unless this document says otherwise).

## Intent

riso-tape's website should be a showcase of riso-tape, built only from riso-tape **(owner)**. Today the root of https://riso-tape.ashutosh-pandey.is-a.dev/ is Storybook, which shows components one at a time but not what a product built with them looks like.

**Success:** a developer who lands on the site installs riso-tape and uses it **(owner)**. Every section leads toward that.

## Goals

- The root is a front page that is itself a riso-tape composition; `/bands/` and `/gazette/` show the other two themes the same way.
- Storybook moves to a path of the same site, `/storybook/` **(owner)**.
- The page makes installing easy: the install command, the code behind each screen, and a three-step getting started.
- Showcase comes before docs **(owner)**: this moves #175's phase 5 (showcases) ahead of phase 1 (docs). The docs, live examples, REPL and rule tips of #175 follow later, in their own PRs.

## Non-goals

- The #175 docs pages, REPL, sandbox origin and rule-aware tips. Not in this work. (The docs came with #350 and the editor with #354, whose sandbox is a page of this site: see `docs/STATUS.md`.)
- Changes to the published package. The site consumes riso-tape; it adds nothing to `packages/core`.
- New components. If a screen needs something riso-tape lacks, the screen is simplified or the gap is filed as an issue, not built into the site.

## Anti-goals (a failure even if it works)

- Site-only CSS that imitates riso-tape instead of using it. Screens use the public components, tokens and grounds; the site's own CSS is layout glue on `--rt-*` variables only.
- Breaking the design rules in `.claude/rules/design.md` (one theme per page, pink never carries text, a word and a shape on every status, display faces 40px and up, no banned patterns).
- Real names, real data or personal details on the public site or the public canvas copy. Fake data only, "Your Name" and `example.com` style placeholders. Gazette screens use made-up parties and places, never real Indian party names or results (see #274).
- Breaking the existing paths: `/playground/`, `/type/` and `/grounds/` keep working.

## Constraints

- **Canvas first** (`.claude/rules/design.md`): the front page starts as a board on the one design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx), and the owner gives an opinion before any site code. Boards copied into `design/canvas/` must carry no personal details; Gazette boards with real-world data stay private.
- Next.js App Router, static export, on the existing `riso-tape` Vercel project **(owner, #175)**. No Vercel-only runtime features.
- `apps/site` imports only public package exports; the production build uses the packed release tarball, so the site is also a consumer check **(owner, #175)**.
- Layout per `DESIGN.md` 2.10; verify at 1120, 1440, 1920 and 390 px. Every animation has a reduced-motion form.
- Every change goes through an issue, a branch off `dev` and a PR (CLAUDE.md workflow).

## Approaches considered

1. **Next.js app in `apps/site` (picked).** Uses the React components as users do, proves they work in Server Components, matches #175.
2. Plain HTML pages like today's `site/`. Rejected: cannot use the React components, so it would not show what users install.
3. A Vite React app. Rejected: works, but reverses the owner's Next.js decision in #175 for no gain.

Theming the three screens: (A) one page with a switch that re-themes every screen, which keeps the rule but shows each screen in themes it wasn't designed for; (B) three themed sections on one page, which needs an exception to "one theme per page"; (C) one theme per route. **The owner picked C.**

## Design

### Site map

| Path | What |
|---|---|
| `/` | Showcase front page, Overprint (new) |
| `/bands/` | Showcase page, Bands (new) |
| `/gazette/` | Showcase page, Gazette (new) |
| `/storybook/` | Storybook, moved from the root |
| `/playground/` | The 3D scene, unchanged |
| `/type/`, `/grounds/` | Unchanged |

**One theme per route (owner, option C).** Each route is its own page in one theme, so the rule "one theme per page" holds with no exception, and each screen is shown in the theme it suits. `data-theme` is set on `<html>` per route.

Old Storybook deep links at the root (`/?path=/docs/...`, `/iframe.html`) redirect to `/storybook/...` via `vercel.json`, so links already shared keep working.

### Every showcase page, top to bottom

1. **Header:** wordmark, theme tabs (Overprint `/`, Bands `/bands/`, Gazette `/gazette/`) as links, the current one marked; links to Docs, Storybook and GitHub.
2. **Hero:** the cassette composition, the name, one line on what riso-tape is, and `npm install @datacrusade1999/riso-tape` with a copy button. The same hero on every route, in that route's theme.
3. **The route's showcase screen:**
   - `/` Overprint: a service dashboard (status chips, a live chart, a log).
   - `/bands/`: a launch or sign-up page (call to action with its sticker, the Aurora ground).
   - `/gazette/`: a results page on made-up data (legend, swatches, table, chart).
4. **"See the code"** toggle under the screen: its imports and JSX, with a copy button.
5. **Getting started:** three steps (install, import the CSS in order, use a component), each copyable, plus the line to turn on this route's theme.
6. **Footer:** links (npm shows the version), the licence. No version number: production builds from the promotion push, before the release is out (#320).

Rough shape (each route):

```
[ riso-tape   Overprint | Bands | Gazette ]   Docs  Storybook  GitHub
┌ cassette hero: name, one line, npm install [copy] ┐
├ this theme's showcase screen        [See the code] ┤
├ Getting started: 1 install  2 CSS  3 component     ┤
└ footer: links, licence ────────────────────────────┘
```

### Build

- `scripts/build-site.sh` builds `apps/site` into `_site/`, copies Storybook into `_site/storybook/` (Storybook built with that base path), and keeps the playground and `site/` pages as today.
- The "See the code" snippets come from the screen source files themselves, so the code shown is the code running.

### Order of work

1. Canvas board for the front page; owner's opinion.
2. Site skeleton: `apps/site`, the build change, Storybook at `/storybook/` with redirects.
3. The hero, the three routes and their screens, getting started.
4. Update #175 and `docs/STATUS.md` to the showcase-first order.

## Calls made after the builder check (Claude's, correctable)

- **Tarball:** in local work `apps/site` uses the workspace package. `scripts/build-site.sh` builds core, runs `npm pack`, and installs that tarball into `apps/site` before `next build`, so the production site runs on exactly what users install.
- **Missing pieces:** the screens use only what ships today. The Bands screen's sticker comes from `CallToAction`'s own look. The Gazette screen uses `Legend`, `Swatch`, `DataTable` and `LiveChart`; the share bar is added when #268 ships it, not built in the site.
- **Header:** since #312 the site uses `SiteHeader` with a `SegmentedNav` and `phoneLinks="stacked"`; nothing in it is hand-built.
- **Redirects:** only Storybook's own root entry points redirect to `/storybook/`: `/?path=...` (matched on the `path` query) and `/iframe.html`, `/index.json`. `/type/`, `/grounds/`, `/playground/` and `/` itself are untouched. The Storybook story checks run against `/storybook/`.
- **Docs link** goes to `/docs/` (#350, 2026-12-23); it went to the repo README's "Use it today" section before that. **"See the code"** shows the screen's source file (imports plus JSX); screens are kept short enough for that.
- **Canvas gate:** the skeleton and the Storybook move (step 2) change no look, so they may start before the board is approved; the hero and screens (step 3) wait for the owner's opinion.

## Left to the builder

- Next.js and tooling versions, folder layout inside `apps/site`, and how snippets are extracted from source.
- The exact fake data and copy on each screen, within the anti-goals above.
- Which riso-tape components each screen uses, as long as they are public exports.
