# Versioning and breaking changes

riso-tape follows [semantic versioning](https://semver.org/). Versions are cut by `.github/workflows/release.yml` on every promotion from `dev` to `main`; nobody edits the version in `package.json`. This page says what counts as breaking, how a breaking change is marked, and where its migration note goes.

## How the version is chosen

The release reads the Conventional Commit subjects since the last `v*` tag, counting only commits that touch `packages/core` or `tokens` (what the package is built from):

| Commit | Bump |
|---|---|
| `type!: ...` subject, or a `BREAKING CHANGE:` footer | major |
| `feat: ...` | minor |
| `fix:`, `perf:`, `revert:` | patch |
| `build`, `chore`, `ci`, `docs`, `refactor`, `style`, `test` | none |

The highest bump wins. The arithmetic is plain: a major bump from `0.3.0` gives `1.0.0`.

## Before 1.0 and after

- **Until 1.0** the API is still settling. A `!` subject or a `BREAKING CHANGE:` footer would jump straight to `1.0.0`, so 0.x carries neither, except in the PR that cuts 1.0. A change that would be breaking ships as a `feat` whose subject says what changed, with its migration note in a `Migration:` footer (below), and the deprecation rules still apply wherever they can.
- **1.0** is cut on purpose by one PR titled with `!` (for example `feat(react)!: 1.0, a stable API`) whose migration note states the stability promise. The 1.0 scope is recorded in `docs/STATUS.md`.
- **From 1.0** every breaking change is marked, and only a major release removes or renames anything. Deprecate first, remove in the next major.

## What is breaking

Anything that can make a consumer's working code, styles or types fail after an upgrade:

**Tokens and CSS**
- Removing or renaming a token path, which removes its `--rt-*` variable, its Tailwind utility and its JS key.
- Changing a token's `$type`, or moving it to a group Tailwind maps differently (its utility disappears).
- A value change that flips a contrast result: a pair that passed now fails, or a pair the table bans becomes the only way to reach a role. (The contrast gate blocks a gated pair from failing; this covers pairs a consumer combines themselves from the published roles.)
- Removing or renaming a CSS file in the exports map (`css/tokens.css`, `css/page.css`, `css/grounds.css`, `react/styles.css`, a face file), a ground name, or the cascade layer names (`riso-tape`, `riso-tape.*`).
- Raising the browser floor (README "Browser support").

**Components**
- Removing a component, a prop or a variant value, or renaming one.
- Changing a prop's type so code that compiled no longer does, or changing a default so the same props render differently in a way that matters (a different element, a removed state).
- Changing DOM structure or class names consumers may target: the `rt-*` classes, the `data-*` attributes the CSS keys on, and the element a component renders (`button` to `a`, `ul` to `div`).
- Changing a component's server or client status. Server-safe to client breaks Server Component imports; client to server-safe changes which props can be passed.
- Raising a peer dependency's major (`react`, `three`).

**Not breaking** (`feat` or `fix`): a new token, component, prop or variant; a new value for an existing token that keeps every contrast result; fixing a visual bug to match the spec; adding a dark-theme override; internal refactors that keep the DOM, classes and types.

## Deprecating first

Tokens: follow `docs/tokens.md` ("Deprecating a token"): add DTCG `$deprecated`, which the build marks in `tokens.css` and `tokens.d.ts` and warns about, keep the token for at least one minor release, remove it in the next major.

Components and props: mark the prop or export with an `@deprecated` JSDoc tag naming the replacement, warn once in development, keep it for at least one minor release, remove it in the next major.

## Migration notes

Every breaking change carries a note telling consumers what to search for and what to write instead.

- Write it in the PR body under a `## Migration` heading (the PR template has the section).
- Squash merges into `dev` keep only the PR title, so the merge (`/merge-pr`) puts the note into the squash commit as its body: `BREAKING CHANGE: <note>` from 1.0 on (and in the PR that cuts 1.0), `Migration: <note>` before 1.0, which carries the note without triggering the major bump.
- The release notes list breaking subjects under "Breaking changes" and every `BREAKING CHANGE:` or `Migration:` footer under "Migration notes", ahead of features and fixes (`.github/scripts/release-notes.mjs`). A footer runs until the next trailer git knows (`Signed-off-by:`, `Refs:` and the like), so a note may span lines.
- There is no CHANGELOG file: the GitHub release notes are the changelog.
