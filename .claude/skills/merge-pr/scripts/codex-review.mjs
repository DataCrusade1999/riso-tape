#!/usr/bin/env node
// Reports the Codex review state of a PR for its current head commit.
// Usage: node .claude/skills/merge-pr/scripts/codex-review.mjs <pr-number>
//
// First line is one of:
//   done-clean   Codex reviewed the head and found nothing
//   done-found   Codex reviewed the head and filed findings (listed below)
//   running      a review of the head is in progress
//   approved     Codex already passed this PR (a clean review or a thumbs-up) on an
//                earlier commit: do not ask it to review again, unless CodeRabbit does
//                not apply and no bot reviewed the head (SKILL.md, gate item 2); the
//                "asked for this head" line says whether that one request was made
//   stale        the last review is of an older commit: comment "@codex review"
//   quota        Codex posted a usage-limit notice instead of reviewing
//   none         Codex has not commented on this PR at all
// Inline findings follow, one block each, for the head commit.
import { execFileSync } from "node:child_process";

const n = process.argv[2];
if (!n) throw new Error("usage: codex-review.mjs <pr-number>");
const BOT = "chatgpt-codex-connector[bot]";
const gh = (...a) => JSON.parse(execFileSync("gh", a, { encoding: "utf8", maxBuffer: 64 << 20 }));
const repo = gh("repo", "view", "--json", "nameWithOwner").nameWithOwner;
const head = gh("pr", "view", n, "--json", "headRefOid").headRefOid;

// --paginate with --slurp returns an array of pages.
const pages = (path) => gh("api", "--paginate", "--slurp", path).flat();
const allComments = pages(`repos/${repo}/issues/${n}/comments`);
const comments = allComments.filter((c) => c.user.login === BOT);
const inline = pages(`repos/${repo}/pulls/${n}/comments`).filter((c) => c.user.login === BOT);

let state = "none";
let reviewed = null;
let cleanBefore = false; // Codex finished a review of some commit with no findings
let cleanAtHead = false; // ...and that commit is the head
for (const c of comments) {
  if (/usage limits/i.test(c.body)) state = "quota";
  if (/codex-review-receipt[\s\S]*Didn't find any major issues/i.test(c.body)) {
    cleanBefore = true;
    const sha = c.body.match(/Reviewed commit:\*\*\s*`([0-9a-f]{7,40})`/i)?.[1];
    if (sha && head.startsWith(sha)) cleanAtHead = true;
  }
  const m = c.body.match(/codex-review-state:v1 (\{.*?\})\s*-->/s);
  if (!m) continue;
  const s = JSON.parse(m[1]).code_review;
  reviewed = s.commit_sha;
  if (s.status === "completed" && !s.has_any_findings) cleanBefore = true;
  if (s.commit_sha !== head) state = "stale";
  else if (s.status !== "completed") state = "running";
  else state = s.has_any_findings ? "done-found" : "done-clean";
}
// Codex also gives the PR a thumbs-up reaction when a review is clean.
const thumbsUp = pages(`repos/${repo}/issues/${n}/reactions`).some((r) => r.user.login === BOT && r.content === "+1");
// A clean receipt names the commit it reviewed; the review-state marker can still carry
// findings from earlier commits, so the receipt wins for the head.
if (cleanAtHead) state = "done-clean";
// Once Codex has passed the PR, a later push does not need another Codex review.
if ((cleanBefore || thumbsUp) && (state === "stale" || state === "none")) state = "approved";

console.log(state);
console.log(`head ${head.slice(0, 12)}, last reviewed ${reviewed ? reviewed.slice(0, 12) : "never"}`);
if (state === "approved") {
  const headDate = gh("api", `repos/${repo}/commits/${head}`).commit.committer.date;
  const asked = allComments.some((c) => c.user.login !== BOT && /@codex review/i.test(c.body) && c.created_at >= headDate);
  console.log(`asked for this head: ${asked ? "yes" : "no"}`);
}
for (const c of inline.filter((c) => c.commit_id === head || c.original_commit_id === head)) {
  console.log(`\n--- ${c.path}:${c.line ?? c.original_line} (comment ${c.id})\n${c.body.trim()}`);
}
