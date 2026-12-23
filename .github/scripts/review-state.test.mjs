// The merge gate reads the bots' reviews from their comments (.claude/skills/merge-pr/scripts/review-state.mjs).
// The layouts here are cut down from real ones: #361 and #430 (#431).
import { test } from "node:test";
import assert from "node:assert/strict";
import { codexState, hasFindings, outOfReviews, rowsOf } from "../../.claude/skills/merge-pr/scripts/review-state.mjs";

const HEAD = "a".repeat(40);
const OLD = "b".repeat(40);
const badge = (name) => `<details>\n<summary><sub><picture><img width="36" alt="${name}" src="https://example.com/x.svg" /></picture></sub> · 1</summary>\n<ol>`;
const row = (title, severity) => `<li><div><strong>${title}</strong></div>\n<div><code>menu.tsx</code>, lines <code>138</code> · <strong>Functional Correctness</strong> · <strong>${severity}</strong> · <strong>Quick win</strong></div>\n<div>Run <code>place</code> &amp; clean up.</div>\n<!-- cr-comment:v1:1 --></li>`;
const inline = '<li><a href="https://example.com">Held by a thread.</a><!-- actionable-inline:1 --></li>';
const review = (heading, ...sections) => ({
  id: 7,
  commit_id: HEAD,
  body: `<!-- layout:v1 -->\n\n## ${heading}\n\n${sections.map((s) => `${s}\n</ol>\n</details>`).join("\n\n")}\n\n> [!NOTE]\n> Quiet mode is enabled.\n<li>not a finding</li>`,
});

test("the layout since 2026-12: the severity is the word in the row", () => {
  const r = review("Review comments\n\n#### Inline Comments", badge("Major") + inline, badge("Additional comments") + row("Place it again.", "Minor") + row("Keep the focus.", "Critical"));
  assert.equal(hasFindings(r), true);
  assert.deepEqual(rowsOf(r).map((f) => f.severity), ["Minor", "Critical"]);
  assert.match(rowsOf(r)[0].text, /^Place it again\.\nmenu\.tsx, lines 138 .*\nRun place & clean up\.$/);
  assert.equal(rowsOf(r)[0].commit, HEAD);
});

test("the older layout: the severity is the badge over the rows", () => {
  const r = review("Actionable comments: 2", badge("Major") + inline + row("Unsafe.", "Minor"), badge("Trivial") + row("A name.", "Minor"));
  assert.deepEqual(rowsOf(r).map((f) => f.severity), ["Major", "Trivial"]);
});

test("a review with no list has no findings", () => {
  assert.equal(hasFindings({ body: "Thanks!" }), false);
  assert.deepEqual(rowsOf({ id: 1, commit_id: HEAD, body: "Thanks!" }), []);
});

test("both of CodeRabbit's limit notices count", () => {
  assert.equal(outOfReviews({ body: "> ## Review limit reached\n> Next included review available in 45 minutes." }), true);
  assert.equal(outOfReviews({ body: "Rate limit exceeded" }), true);
  assert.equal(outOfReviews({ body: "No actionable comments were generated" }), false);
});

const summary = (commit_sha, status, has_any_findings = false) => ({ body: `<!-- codex-review-state:v1 ${JSON.stringify({ code_review: { commit_sha, has_any_findings, status }, security_review: { status: null } })} -->` });
const limits = { body: "You have reached your Codex usage limits for code reviews." };

test("a Codex run that failed is not a review", () => {
  assert.deepEqual(codexState([summary(HEAD, "failed", true)], HEAD), { state: "failed", reviewed: null, cleanBefore: false });
  assert.deepEqual(codexState([summary(HEAD, "failed", true), limits], HEAD), { state: "quota", reviewed: null, cleanBefore: false });
});

test("a Codex run that finished is one, and a later push makes it stale", () => {
  assert.equal(codexState([], HEAD).state, "none");
  assert.equal(codexState([summary(HEAD, "in_progress")], HEAD).state, "running");
  assert.deepEqual(codexState([summary(HEAD, "completed", true)], HEAD), { state: "done-found", reviewed: HEAD, cleanBefore: false });
  assert.deepEqual(codexState([summary(HEAD, "completed")], HEAD), { state: "done-clean", reviewed: HEAD, cleanBefore: true });
  assert.deepEqual(codexState([summary(OLD, "completed")], HEAD), { state: "stale", reviewed: OLD, cleanBefore: true });
  const receipt = { body: `<!-- codex-review-receipt --> Didn't find any major issues. **Reviewed commit:** \`${HEAD.slice(0, 10)}\`` };
  assert.equal(codexState([summary(OLD, "completed", true), receipt], HEAD).state, "done-clean");
});
