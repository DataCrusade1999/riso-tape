#!/usr/bin/env node
// Reports the Codex review state of a PR for its current head commit.
// Usage: node .claude/skills/merge-pr/scripts/codex-review.mjs <pr-number>
//
// First line is one of:
//   done-clean   Codex reviewed the head and found nothing
//   done-found   Codex reviewed the head and filed findings (listed below)
//   running      a review of the head is in progress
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
const comments = pages(`repos/${repo}/issues/${n}/comments`).filter((c) => c.user.login === BOT);
const inline = pages(`repos/${repo}/pulls/${n}/comments`).filter((c) => c.user.login === BOT);

let state = "none";
let reviewed = null;
for (const c of comments) {
  if (/usage limits/i.test(c.body)) state = "quota";
  const m = c.body.match(/codex-review-state:v1 (\{.*?\})\s*-->/s);
  if (!m) continue;
  const s = JSON.parse(m[1]).code_review;
  reviewed = s.commit_sha;
  if (s.commit_sha !== head) state = "stale";
  else if (s.status !== "completed") state = "running";
  else state = s.has_any_findings ? "done-found" : "done-clean";
}

console.log(state);
console.log(`head ${head.slice(0, 12)}, last reviewed ${reviewed ? reviewed.slice(0, 12) : "never"}`);
for (const c of inline.filter((c) => c.commit_id === head || c.original_commit_id === head)) {
  console.log(`\n--- ${c.path}:${c.line ?? c.original_line} (comment ${c.id})\n${c.body.trim()}`);
}
