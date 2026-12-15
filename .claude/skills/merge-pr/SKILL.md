---
name: merge-pr
description: Merge a pull request in riso-tape, after waiting for the Codex and CodeRabbit reviews and triaging their findings. Covers an issue branch into dev, a Dependabot PR into dev, and a dev to main promotion (which cuts an automatic release). Checks the gates, previews the release, merges with the method the rules allow, and verifies the release afterwards. Use it whenever a riso-tape PR is ready to merge, or when the user types /merge-pr; Claude merges and releases on its own here.
argument-hint: "[PR number]"
---

# Merge a pull request in riso-tape

In this repo the owner has given standing approval (2026-12-08) for Claude to merge PRs and cut releases without asking. So this skill decides on its own wherever it would otherwise ask, by the rules below, and reports what it decided. A merge into `main` triggers `release.yml`, which creates a `v*` tag. Tags here can't be moved or deleted, so a mistaken merge leaves a permanent release. That is why the gates come before the merge, not after, and why a gate that fails means *don't merge yet*, not *ask*.

## 1. Find the PR

- Use the number in the arguments if there is one. Otherwise, list open PRs: `gh pr list --json number,title,baseRefName,headRefName,author`.
  - If there is exactly one, use it.
  - If there are several, take them in dependency order: issue branches and Dependabot PRs into `dev` first, then the promotion, so the promotion carries them.
- Read it: `gh pr view <n> --json number,title,state,baseRefName,headRefName,headRepositoryOwner,author,mergeable,mergeStateStatus,isDraft,url`.

## 2. Classify it

| Kind | Base | Head | Author |
|---|---|---|---|
| Issue branch | `dev` | a branch from this repo, e.g. `feat/12-dns-tooltip` | the owner |
| Dependency update | `dev` | `dependabot/...` | `dependabot[bot]` |
| Promotion | `main` | `dev`, from this repo | the owner |

Work reaches `dev` as one squashed commit per PR (signed by GitHub), and reaches `main` through a merge commit (also signed by GitHub), so every commit on `main` is Verified and so is the commit each release tag points at.

Anything else: stop and explain why. Examples are a PR into `main` from a branch other than `dev`, a PR from a fork, or a draft. The promotion guard and the PR gate exist so these never merge. Don't work around them.

## 3. Gate on checks and mergeability

- `gh pr checks <n>`. If any check other than `CodeRabbit` is pending, wait for those checks only. `gh pr checks <n> --watch` would also wait on `CodeRabbit`, which is CodeRabbit's review in progress and is waited for in step 5, in parallel with Codex. So use Monitor with an until-loop on `gh pr checks <n> --json name,bucket --jq '[.[] | select(.name != "CodeRabbit" and .bucket == "pending")] | length'` reaching `0`.
- If anything failed, stop and don't merge. Show the failing job's log with `gh run view <run-id> --log-failed`, summarise the cause, and propose a fix. Fixes land on `dev`, never on `main`.
- A check reported as `skipping` counts as passing. Dependency review and the promotion guard skip on push runs.
- `mergeable` must be `MERGEABLE`. If it is `CONFLICTING`, stop.

## 4. Kind-specific checks

### Promotion: preview the release

Run `node .claude/skills/merge-pr/scripts/preview-release.mjs` from the repo root. It runs the release workflow's own version step against `origin/dev` and prints one of two results:

- `release=false`: nothing under `packages/core` or `tokens` changed with a `feat`, `fix`, `perf`, `revert` or breaking commit. The merge ships no release. Say so and continue.
- `release=true` with `tag=vX.Y.Z`: say which version this merge will publish. A minor or patch release goes ahead.
  - If the bump is **major** (before 1.0 that includes the jump from `0.x` to `1.0.0`), check that it is meant. List the commits that caused it: `git log <last_tag>..origin/dev --no-merges --format='%h %s' -- packages/core tokens`. A breaking change is real when the commit removes or renames something consumers use: an export, a token path, a `--rt-*` variable or a CSS file.
    - If it is real, go ahead.
    - If a stray `!` or `BREAKING CHANGE` caused it, fix the subject on `dev` before promoting: reword the commit with a non-interactive rebase (it is re-signed with the owner's key), then `git push --force-with-lease=dev:<old dev SHA> origin HEAD:refs/heads/dev`, which uses the owner's admin bypass of `permanent-branches`. The tag can't be undone afterwards.

### Issue branch: check the title and the issue

- The PR title becomes the squashed commit's subject on `dev`, and later on `main`, where `release.yml` reads it to choose the version. So it must be a Conventional Commit: `type(scope)!: summary`, with type one of feat, fix, perf, revert, refactor, build, chore, ci, docs, style, test. The `pr title` check in CI enforces the format. Also check that the type fits the change; a feature titled `chore:` would ship without a release. If the title is wrong, fix it with `gh pr edit <n> --title ...` and say what you changed.
- The PR must close an issue: `gh pr view <n> --json closingIssuesReferences` should list one. If it lists none, find the matching open issue (`gh issue list`) and add `Closes #<issue>` to the body. If no issue fits, open one that describes the change and link it.

### Dependency update: check the size of the bump

- Read the version change from the PR title and body ("from 5.1.2 to 5.2.0"). A grouped PR lists several packages; check every one.
- If every package moves within its major version, continue.
- If any package moves to a new major, read its release notes or changelog for the versions in between (`gh release view` on its repo, or the PR body's release notes section). Check each breaking change against how this repo uses the package.
  - If none applies and CI is green, merge.
  - If one applies and the fix is small, fix it on the Dependabot branch, then go back to step 3.
  - If the fix is larger, leave the PR open, open an issue for the migration, and report it.

## 5. Wait for the bot reviews, then triage them

Two bots review PRs here, and both must be settled before a merge: the owner added CodeRabbit on 2026-12-08 alongside Codex. Wait for them in parallel, then triage every finding from either with the same rules (below).

**Ask a bot only after CI passes on the head (owner, 2026-12-13).** Comment `@codex review`, `@coderabbitai review` or `@coderabbitai full review` only once every check of the current head other than `CodeRabbit` is `pass` or `skipping` (step 3). After pushing a fix, wait for its CI first; if CI fails, fix that and push before asking, so a review is never spent on a head that will change.

**The review gate: no PR merges without a bot review (owner, 2026-12-12, #247).** A PR merges only when both of these hold:

1. Each bot that applies has reviewed the PR at some commit. CodeRabbit does not apply when it skips the PR by design: a promotion, a PR by an author in `ignore_usernames` in `.coderabbit.yaml` (Dependabot; it posts nothing on those, so the script reports `none`), or a "Review skipped" notice from its own configuration (path filters). Codex always applies. When CodeRabbit applies but fails, the `/code-review` fallback below stands in for it.
2. The current head was reviewed by at least one bot: Codex `done-clean`, `done-found` (triaged) or `approved` at the head, or a CodeRabbit review of the head (or a `/code-review` of the head, under the fallback). Commits pushed after the last review, fixes included, need a new review. This overrides every "don't ask again" note below: when no bot has reviewed the head, comment `@coderabbitai review` (it reviews only the new commits), or `@codex review` if Codex is not yet `approved`. When CodeRabbit does not apply (item 1), Codex is the only bot that can review the head, so comment `@codex review` once for that head even when Codex is `approved` (#252).

If the gate is not met because a bot is out of quota, never answers a request within 15 minutes, or is still running after 15 minutes, **hold the PR**, unless that bot is CodeRabbit: then the `/code-review` fallback below takes its place. A bot that is out of quota does not hold the PR when both items above are met without it (the `quota` states below say when). Don't merge it. Leave it open with a PR comment naming what it waits for ("Held: no bot review of <sha>, Codex quota"), go on to the next PR, and list it as held in the report. A later `/merge-pr` run picks it up again. Nothing else overrides the gate, including the standing approval to merge, CI being green, a small diff, a Dependabot patch bump or your own review of the diff. The `/code-review` fallback is not your own review: it is the owner's chosen stand-in for CodeRabbit, run only as described below. Only the owner can waive it, and only for a PR they name ("merge #n without the bot reviews").

### CodeRabbit

**Promotions skip CodeRabbit.** It auto-reviews only PRs into the default branch (`dev`); on a PR into `main` it posts "Review skipped" and never runs. Every commit a promotion carries was already reviewed in its own PR into `dev`, so don't wait for CodeRabbit, don't ask it with `@coderabbitai review`, and say in the report that the promotion had no CodeRabbit review by design. Codex still reviews the promotion.

`coderabbitai[bot]` runs on `.coderabbit.yaml`, which is its whole configuration (the web app's settings are ignored). It reviews a PR once, when it opens, and shows a `CodeRabbit` check while it works; like Codex, it doesn't re-review later pushes on its own. With the `quiet` profile, only Critical and Major findings get inline threads, and one thread can hold several findings. Some (architecture findings) appear only in the review body, with no thread. Minor and Trivial findings are folded into collapsed sections of the review body; the script lists them as `folded`. Skim them and act on one only if it blocks by the rule below; they need no reply each. Before the merge, file **one combined `review-followup` issue per PR** for the folded findings that hold up: list each with its first sentence and file. Skip the ones that don't hold up, and don't file an issue if none do. The script also lists `earlier-review` findings: rows of the latest review when the head has moved past it. Check that each was triaged. Check its state:

```
node .claude/skills/merge-pr/scripts/coderabbit-review.mjs <n>
```

- `running`: wait, as for Codex below. A large PR can take 10 minutes, and its first review shows no check until it finishes; the script reads the "Currently processing" walkthrough comment instead. Don't comment `@coderabbitai review` while it runs: the request queues and later reviews whatever was pushed meanwhile.
- `earlier`: CodeRabbit reviewed an earlier commit of this PR and no thread is open. Before treating it as settled, look at what it hasn't seen: `git diff <last reviewed>..<head> --stat`, using the SHA the script prints. If those commits only fix findings and Codex reviewed the head, it is settled; don't ask again. If no bot reviewed the head (gate item 2), or the commits add new logic, comment `@coderabbitai review` once and wait for that review.
- `none`: CodeRabbit hasn't reviewed any commit of this PR (on the free open-source plan, a repo with few stars may need a manual trigger). When CodeRabbit does not apply (gate item 1: a promotion, a Dependabot PR, or a "Review skipped" notice, which the script also reports as `none`), this is expected: don't ask it, and Codex alone must meet the gate. Otherwise ask once with `@coderabbitai review`; if nothing arrives within 15 minutes, use the `/code-review` fallback below: gate item 1 needs a CodeRabbit (or fallback) review of some commit, and a Codex review of the head does not stand in for it.
- `stale`: the head moved while the script ran. Run it again.
- `quota`: it posted a rate-limit or "Review failed" notice (a used-up trial quota shows as "Review failed"). Open threads from earlier reviews are still listed: triage each one by the rules below first, and the blocking rule still applies to them. Then the review gate decides: if CodeRabbit reviewed an earlier commit of this PR and Codex reviewed the head, go on and say the head had no CodeRabbit review. Otherwise, if nobody has asked since the notice, ask once with `@coderabbitai review` in case the quota came back; on another notice, or nothing within 15 minutes, use the `/code-review` fallback below.
- `done-clean`: no open CodeRabbit thread, and the head's review has no body-only finding.
- `done-found`: triage every finding the script lists: each finding in an open thread (from any review of the PR), and each body-only finding of the head's review. CodeRabbit's severity (Critical, Major, Minor, Trivial) is only an input: the triage below decides what blocks.

A thread you resolve stays resolved. Re-reviews are on request only: after a push that changes behaviour beyond a small triage fix (new logic, a rewrite, a new file), comment `@coderabbitai review` once to review the new commits, or `@coderabbitai full review` to review the whole PR again. Don't ask after a small fix for a finding, unless no bot has reviewed the head (gate item 2).

### Claude's `/code-review`, when CodeRabbit fails (owner, 2026-12-15, #288)

When CodeRabbit applies to the PR (gate item 1) but the `none` or `quota` state above sends you here, Claude Code's `/code-review` reviews the PR in CodeRabbit's place. It never stands in for Codex: if Codex is out too, the PR is held as before.

1. Wait until CI passes on the head, as before asking a bot. Then run `git fetch origin`: the review reads the root `REVIEW.md` from `origin/dev` as of the last fetch.
2. Invoke the `code-review` skill with `high <n> --comment`. Always use `high`, the level `/eval-builder` measures (#289), and never `max` or `ultra`. `--comment` posts each finding as an inline PR comment.
3. Post one PR comment with the full head SHA: `Claude /code-review (high) of <sha>: <k> findings`, or `: no findings`. A clean run posts nothing else, so this comment is the only record that the head was reviewed.
4. Triage each finding with the table below, as for a bot.

A `/code-review` of some commit meets gate item 1 in CodeRabbit's place, and a `/code-review` of the head counts as a review of the head (gate item 2). To find earlier runs, use `gh pr view <n> --json comments --jq '.comments[].body | select(startswith("Claude /code-review"))'`. After a push, if no bot has reviewed the new head, run the fallback again on that head instead of asking CodeRabbit. Say in the report that `/code-review` stood in for CodeRabbit, and why.

### Codex

The `chatgpt-codex-connector[bot]` reviews PRs here, but only when a PR is **opened**, not on later pushes. Check its state for the current head:

```
node .claude/skills/merge-pr/scripts/codex-review.mjs <n>
```

- `running`: wait. Use Monitor with an until-loop over the script (about every 60 seconds, giving up after 15 minutes) rather than polling by hand. Never merge while a review is running; still running after 15 minutes means hold the PR, unless Codex reviewed an earlier commit of this PR and CodeRabbit (or the `/code-review` fallback) reviewed the head.
- `approved`: Codex already passed this PR, with a clean review ("Didn't find any major issues") or a 👍 reaction on the PR, at an earlier commit. **Don't ask it to review again**; CodeRabbit covers later pushes, so if commits came after the approval, CodeRabbit must review the head (comment `@coderabbitai review` once), or the `/code-review` fallback when CodeRabbit fails, or the PR is held. The one exception: when CodeRabbit does not apply (a promotion, a Dependabot PR, a "Review skipped" notice) and no bot reviewed the head, comment `@codex review` once for that head (gate item 2), unless the script's `asked for this head: yes` line says it was already asked; then wait as above, and hold the PR if no review of the head arrives within 15 minutes.
- `stale`: the head moved since the last review, and Codex hasn't passed the PR yet. Comment `@codex review` on the PR (`gh pr comment <n> --body "@codex review"`) and wait as above.
- `none`: if the PR was opened in the last ~10 minutes, wait for the review to appear. Otherwise ask for one with `@codex review`, and if nothing arrives within 15 minutes, hold the PR: gate item 1 needs a Codex review of some commit, and a CodeRabbit review of the head does not stand in for it.
- `quota`: Codex posted a usage-limit notice instead of reviewing. If CodeRabbit (or the `/code-review` fallback) reviewed the head and Codex reviewed an earlier commit, go on and say so in the report. Otherwise hold the PR; a quota is never a reason to merge without a review.
- `done-clean`: nothing to triage.
- `done-found`: triage every finding the script lists, as below. Its inline comments can lag the summary by a minute; if the script says `done-found` but lists nothing, run it again.

### Triage each finding

Confirm the problem yourself before deciding anything: read the code it points at, run it, or check the docs. Both bots' problem reports are usually right, but their suggested fixes are sometimes wrong, so judge the fix separately. Then choose one outcome per finding:

| Outcome | When | What to do |
|---|---|---|
| **Fix on the branch** | The problem is real, the fix is small (a few lines, no design decision) and it belongs to this PR's change | Fix it on the PR's branch. On a promotion the branch is `dev`, which takes changes through issue branches, so open a quick issue branch into `dev` for the fix, merge it, and the promotion picks it up. Push, reply in the finding's thread naming the fixing commit, and resolve the thread. |
| **Follow-up issue** | The problem is real, but the fix is large, outside this PR's scope or needs a decision | `gh issue create` with the finding, a link to the comment and a `review-followup` label (create it with `gh label create review-followup` if it is missing). Reply in the thread with the issue link. |
| **Decline** | The problem does not hold up | Reply in the thread with the evidence (file and line, command output or a doc link), and resolve it. CodeRabbit learns from replies in its threads, so when the reason is a rule for this repo, say it as one ("In this repo, ... because ..."). |

A body-only CodeRabbit finding has no thread to reply in or resolve. Record its outcome in one PR comment (`gh pr comment <n>`) that quotes each such finding's first sentence with its outcome; the next review of the head no longer lists it unless CodeRabbit raises it again.

Blocking rule: **our triage decides what blocks, not the bot's label.** A bot's P1 or Critical/Major badge only says how urgent it thinks the finding is. Judge each finding on its own merit. It blocks only if you confirmed, in triage, that this PR introduces a bug or security problem with real impact: data loss, a wrong or broken release, a security hole, or a workflow that silently does the wrong thing in normal use. A blocking finding is fixed on this PR, even if the fix is bigger than a "fix on the branch" normally is. Everything else that is real goes to a `review-followup` issue, and the PR merges: narrow races, unlikely edge cases, hardening, and anything outside this PR's change. Don't keep pushing fixes just because a bot keeps raising findings. List the follow-ups in the report.

Each fix pushed means a new head, so go back to the top of this step: run both scripts, comment `@codex review` only if Codex reports `stale` (never once it is `approved`, except once per head when CodeRabbit does not apply; CodeRabbit is re-asked only as described above), wait, and triage again. Stop once no remaining finding blocks by the rule above and every one is fixed, declined or filed as a follow-up, and the review gate is met. Then merge. If the gate is not met, hold the PR (see the review gate above).

To reply in a thread: `gh api repos/{owner}/{repo}/pulls/<n>/comments/<comment-id>/replies -f body=...`. To resolve one, use the GraphQL `resolveReviewThread` mutation with the thread ID from `gh api graphql` (`pullRequest.reviewThreads`).

## 6. Merge

First gate once more, on everything step 3 let through, now that the bots are done:

- Note the head SHA: `gh pr view <n> --json headRefOid --jq .headRefOid`, the full 40-character SHA (`--match-head-commit` rejects a short one). Its first 12 characters must match the head both review scripts last reported.
- The review gate in step 5 is met for this head, and CodeRabbit's folded findings have been read and filed (one combined `review-followup` issue) or found not to hold up. A green CI is not a substitute for either; a script that merges once checks pass must not run before the bots have settled.
- `gh pr checks <n>` must show every check, `CodeRabbit` included, as `pass` or `skipping`. If CodeRabbit's check failed, treat it like any failed check in step 3.
- Pass `--match-head-commit <sha>` to `gh pr merge` below, so a push after these gates makes the merge fail instead of merging an unreviewed head. Then go back to step 3.

- **Issue branch and dependency update:** `gh pr merge <n> --squash --delete-branch --match-head-commit <sha>`. The commit subject is the PR title plus ` (#<n>)`, with no body. The linked issue closes on merge because `dev` is the default branch.
  - A breaking PR carries its migration note in the PR body under `## Migration` (`docs/versioning.md`). Squash commits keep no body, so pass it as the footer: write `BREAKING CHANGE: <the note>` (from 1.0, or in the PR that cuts 1.0) or `Migration: <the note>` (before 1.0, so the release does not jump to 1.0.0) to a file in the session scratchpad and add `--body-file <file>`; a file keeps backticks and quotes intact, where a quoted `--body` would let the shell run them. The release notes print it under "Migration notes". If a breaking PR has no `## Migration` section, write the note from the diff before merging.
- **Promotion:** `gh pr merge <n> --merge --match-head-commit <sha>`, with the head SHA noted above.
  - Merge commit only: the `main-promotion` ruleset allows no other method. A squash would fold every `feat`/`fix` subject into one commit, and the release would see none of them; a rebase would re-create `dev`'s commits unsigned, so the release tag would not be Verified.
  - Never pass `--delete-branch`, because `dev` is a permanent branch.

### After a promotion: fast-forward dev to main

`main` now holds `dev`'s commits plus the merge commit. Move `dev` up to it so the next promotion PR shows only new work:

1. `git fetch origin`
2. `git push origin origin/main:refs/heads/dev`. This is a fast-forward (main's merge commit has `dev`'s head as a parent), so no force and no bypass. If `dev` moved on during the merge the push is rejected as non-fast-forward; leave `dev` as it is, because the next promotion carries main's merge commit along anyway.
3. Bring the local `dev` along: `git fetch origin` (a rejected push leaves `origin/dev` stale), then `git checkout dev && git merge --ff-only origin/dev`. If that refuses because local `dev` has unpushed commits, `git rebase origin/dev` instead.
4. Check: `git rev-list --count origin/dev..origin/main` should be 0, or 1 (main's merge commit) if the push in step 2 was rejected.

## 7. Verify afterwards

### Promotion

1. Find the release run for the new head of `main`:
   `gh run list -w Release -b main -L 1 --json databaseId,headSha,status`. Confirm its `headSha` is `git rev-parse origin/main`, then watch it with `gh run watch <id> --exit-status`.
2. If the preview said `release=true`:
   - `gh release view vX.Y.Z --json url,assets` should list `datacrusade1999-riso-tape-X.Y.Z.tgz` and the matching `.sigstore.json`.
   - Download the tarball into the session scratchpad, not the repo, and run `gh attestation verify <tgz> -R DataCrusade1999/riso-tape` (the build provenance).
   - The release must be immutable and signed: `gh release verify vX.Y.Z` checks GitHub's release attestation, and `gh release verify-asset vX.Y.Z <tgz>` checks the tarball against it. `gh api repos/{owner}/{repo}/releases/tags/vX.Y.Z --jq .immutable` must print `true`.
3. If the release run failed, show the failed log. Re-running is safe: the workflow skips a tag that already exists, so a run that failed before tagging can be re-run as it is (`gh run rerun <id>`). If the tag exists but the release is missing or incomplete, create the missing release for that tag with the same steps the workflow uses: pack from the tagged commit, attest, then `gh release create <tag> --verify-tag`. Don't delete or recreate anything; the tag rules forbid it anyway.

### Issue branch and dependency update

Watch the CI run on `dev` that the merge started: `gh run list -w CI -b dev -L 1`, then `gh run watch <id> --exit-status`.

## 8. Report

Keep the report to a few lines:

- what was merged (PR number, kind, resulting commit), and that `dev` was fast-forwarded to `main` after a promotion;
- the Codex and CodeRabbit reviews (or the `/code-review` that stood in for CodeRabbit): clean, or each finding with its outcome (fixed in `<sha>`, follow-up `#<issue>`, or declined and why), and which commit each bot last reviewed;
- every PR held by the review gate, with what it waits for;
- the release (version and URL, with the attestation verified) or "no release" and why;
- anything left for the user, such as a failed run.
