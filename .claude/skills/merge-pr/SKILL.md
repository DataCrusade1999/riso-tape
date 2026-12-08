---
name: merge-pr
description: Merge a pull request in riso-tape. Covers a dev to main promotion (which cuts an automatic release) and a Dependabot PR into dev. Checks the gates, previews the release, merges with the method the rules allow, and verifies the release afterwards. Run only when the user types /merge-pr.
argument-hint: "[PR number]"
disable-model-invocation: true
---

# Merge a pull request in riso-tape

The user typing `/merge-pr` is their go-ahead to merge **this one PR**. It does not cover any other PR, and it does not cover the stop-and-ask cases below. A merge into `main` triggers `release.yml`, which creates a `v*` tag. Tags here can't be moved or deleted, so a mistaken merge leaves a permanent release. That is why the gates come before the merge, not after.

## 1. Find the PR

- Use the number in the arguments if there is one. Otherwise, list open PRs: `gh pr list --json number,title,baseRefName,headRefName,author`.
  - If there is exactly one, use it.
  - If there are several, ask which one.
- Read it: `gh pr view <n> --json number,title,state,baseRefName,headRefName,headRepositoryOwner,author,mergeable,mergeStateStatus,isDraft,url`.

## 2. Classify it

| Kind | Base | Head | Author |
|---|---|---|---|
| Promotion | `main` | `dev`, from this repo | the owner |
| Dependency update | `dev` | `dependabot/...` | `dependabot[bot]` |

Anything else: stop and explain why. Examples are a PR into `main` from a branch other than `dev`, a PR from a fork, or a draft. The promotion guard and the PR gate exist so these never merge. Don't work around them.

## 3. Gate on checks and mergeability

- `gh pr checks <n>`. If any check is pending, wait with `gh pr checks <n> --watch`.
- If anything failed, stop and don't merge. Show the failing job's log with `gh run view <run-id> --log-failed`, summarise the cause, and propose a fix. Fixes land on `dev`, never on `main`.
- A check reported as `skipping` counts as passing. Dependency review and the promotion guard skip on push runs.
- `mergeable` must be `MERGEABLE`. If it is `CONFLICTING`, stop.

## 4. Kind-specific checks

### Promotion: preview the release

Run `node .claude/skills/merge-pr/scripts/preview-release.mjs` from the repo root. It runs the release workflow's own version step against `origin/dev` and prints one of two results:

- `release=false`: nothing under `packages/core` or `tokens` changed with a `feat`, `fix`, `perf`, `revert` or breaking commit. The merge ships no release. Say so and continue.
- `release=true` with `tag=vX.Y.Z`: say which version this merge will publish. A minor or patch release goes ahead.
  - If the bump is **major**, stop and ask. Before 1.0 that includes the jump from `0.x` to `1.0.0`. Show which commits caused it: `git log <last_tag>..origin/dev --no-merges --format='%h %s' -- packages/core tokens`. A stray `!` in one subject is an easy mistake to make, and the tag can't be undone.

### Dependency update: check the size of the bump

- Read the version change from the PR title and body ("from 5.1.2 to 5.2.0"). A grouped PR lists several packages; check every one.
- If every package moves within its major version, continue.
- If any package moves to a new major, stop and ask. First read that package's release notes or changelog for the versions in between (`gh release view` on its repo, or the PR body's release notes section). Summarise the breaking changes that touch how this repo uses the package, then wait for a yes.

## 5. Merge

- **Promotion:** `gh pr merge <n> --merge`
  - Use a merge commit only. The `main-promotion` ruleset rejects squash and rebase, and a squash would split `dev` and `main` apart at the next promotion.
  - Never pass `--delete-branch`, because `dev` is a permanent branch.
- **Dependency update:** `gh pr merge <n> --squash --delete-branch`. The squash subject is the PR title (`chore(deps): ...`), which keeps dev's history in Conventional Commit form.

## 6. Verify afterwards

### Promotion

1. Find the release run for the merge commit:
   `gh run list -w Release -b main -L 1 --json databaseId,headSha,status`. Confirm its `headSha` is the merge commit from `gh pr view <n> --json mergeCommit`, then watch it with `gh run watch <id> --exit-status`.
2. If the preview said `release=true`:
   - `gh release view vX.Y.Z --json url,assets` should list `datacrusade1999-riso-tape-X.Y.Z.tgz` and the matching `.sigstore.json`.
   - Download the tarball into the session scratchpad, not the repo, and run `gh attestation verify <tgz> -R DataCrusade1999/riso-tape`.
3. If the release run failed, show the failed log. Re-running is safe: the workflow skips a tag that already exists, so a run that failed before tagging can be re-run as it is (`gh run rerun <id>`). If the tag exists but the release is missing or incomplete, stop and tell the user. Don't delete or recreate anything; the tag rules forbid it anyway.

### Dependency update

Watch the CI run on `dev` that the merge started: `gh run list -w CI -b dev -L 1`, then `gh run watch <id> --exit-status`.

## 7. Report

Keep the report to a few lines:

- what was merged (PR number, kind, merge commit);
- the release (version and URL, with the attestation verified) or "no release" and why;
- anything left for the user, such as a failed run.
