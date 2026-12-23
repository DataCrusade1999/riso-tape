---
paths:
  - .github/**
  - .coderabbit.yaml
---

# `.github/`: workflows, templates, Dependabot

The branch model, merge and release rules live in the root `CLAUDE.md`. This file is the per-workflow detail.

- **Actions are pinned by full 40-character SHA** (with the version in a trailing comment), and only GitHub-owned actions (`actions/*`, `github/*`) and `ossf/*` are allowed. Add any other owner to the repo's allowed-actions list first, as a decision. *(Enforced: `.github/scripts/check-actions.mjs` in the core CI job, for both the SHA pin and the owner.)*
- **Required checks on `main`** (`main-promotion` ruleset): `core (build, contrast, test)`, `playground (typecheck, build, lint)`, `dependency review`, `promotion guard`. Renaming one of these jobs means updating the ruleset in the same change, or every promotion blocks. `storybook (build)` (with the Playwright story checks), `site (build, checks)` (apps/site built against the packed package, with its Playwright checks) and `consumer smoke` (a Next 16 and a Vite app built against the packed package, `scripts/smoke/`) run in CI but are not required.
- **Rulesets:** `permanent-branches` (`main`, `dev`): no deletion, no force push, signed commits required. `release-tags` (`v*`): no deletion, update or force push, so a tag is permanent. `main-promotion`: PR required, merge commit only, required checks, CodeQL gate (the `promotion guard` check is what refuses a head other than `dev`).
- **`release.yml`** runs on every push to `main`: it derives the bump from Conventional Commit subjects touching `packages/core` or `tokens` since the last `v*` tag, stamps the version on the runner (never in `package.json`) and packs in a `pack` job, checks the tarball (`check-pack.mjs`, `size-report.mjs`: only `dist/`, README, LICENSE and `package.json`, every export present, the stylesheet under 28 KB gzipped and 240 KB raw), runs the consumer smokes against it in a `smoke` job, then a `release` job verifies its SHA-256, attests it, creates an immutable release and stages the same tarball on npm, where the version goes live only after the owner approves it with their security key. A PR that touches the release pipeline (the workflow, `check-pack.mjs`, `size-report.mjs`, `scripts/smoke/`) runs `pack` and `smoke` as a dry run with version `0.0.0-dry.<run>`; `release` never runs on a PR. It skips a tag that already exists, so a re-run is safe.
- **`ci.yml`** also holds the `pr title` (Conventional Commit format) and `promotion guard` jobs. **`pr-gate.yml`** closes PRs not opened by the owner or Dependabot, and issues not opened by the owner. The public site is built by Vercel (`scripts/build-site.sh`); there is no Pages workflow (#294). **`scorecard.yml`** is OpenSSF Scorecard.
- **`screen-reader.yml`** (#249) runs the toast stories through NVDA (Windows) and VoiceOver (macOS) with Guidepup, by hand and on PRs that change the toast or the check. Not a required check: a runner's screen reader fails to start now and then. What was said is in each job's summary.
- **Dependabot** (`dependabot.yml`): monthly, for npm (root, `playground/` and the two consumer smoke apps under `scripts/smoke/`) and GitHub Actions, targeting `dev`. Minor and patch bumps are grouped per entry; each major arrives as its own PR. Its PRs go through `/merge-pr` like any other; a major bump needs its changelog read against how the repo uses the package.
- **Test summary** (#310): both Vitest configs take their reporters from `.github/scripts/test-summary.mjs`, which writes one titled block per suite to the job summary in place of Vitest's own.
- **CodeRabbit** is configured only by `.coderabbit.yaml` (no inheritance from the web app's settings).
