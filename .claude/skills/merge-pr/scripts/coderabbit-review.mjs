#!/usr/bin/env node
// Reports the CodeRabbit review state of a PR for its current head commit.
// Usage: node .claude/skills/merge-pr/scripts/coderabbit-review.mjs <pr-number>
//
// CodeRabbit reviews a PR only when asked ("@coderabbitai review"): with fewer than 10 stars the
// free open-source plan gives this repository no automatic reviews, and .coderabbit.yaml turns off
// re-reviews of later pushes. It posts a "CodeRabbit" check while it works. Most findings are inline review threads; some (architecture
// findings) appear only in the review body, with no thread.
//
// First line is one of:
//   done-clean   the head is reviewed, no CodeRabbit thread is open and its review has no body-only finding
//                (a clean review may post only the walkthrough comment, "No actionable comments ... up to <sha>")
//   done-found   there are findings to triage (listed below): open threads from any review, and
//                body-only findings of the head's review
//   earlier      CodeRabbit reviewed an earlier commit of this PR and no thread is open: settled,
//                do not ask it to review again
//   running      CodeRabbit is still working: its check on the head is pending, or its walkthrough
//                comment says "Currently processing" (it posts no check or review until it finishes)
//   quota        CodeRabbit posted a rate-limit notice and has not reviewed the head
//   none         CodeRabbit has not reviewed any commit of this PR: comment "@coderabbitai review" once
//                (a following "auto-review off" line means its fewer-than-10-stars notice is there)
//   stale        the head moved while the script ran: run it again
// Findings follow, one block each: open threads with the comment id to reply to,
// then body-only findings with their severity and the review they came from.
import { execFileSync } from "node:child_process";

const n = process.argv[2];
if (!n) throw new Error("usage: coderabbit-review.mjs <pr-number>");
// Match the GitHub App's bot account, not a login prefix a person could register.
// REST reports it as "coderabbitai[bot]" (type Bot), GraphQL as "coderabbitai" (__typename Bot).
const isBotRest = (u) => u?.login === "coderabbitai[bot]" && u?.type === "Bot";
const isBotGql = (a) => a?.login === "coderabbitai" && a?.__typename === "Bot";
const run = (...a) => execFileSync("gh", a, { encoding: "utf8", maxBuffer: 64 << 20 });
const gh = (...a) => JSON.parse(run(...a));
const [owner, name] = gh("repo", "view", "--json", "nameWithOwner").nameWithOwner.split("/");
const headNow = () => gh("pr", "view", n, "--json", "headRefOid").headRefOid;
const head = headNow();

// Read the check before the reviews: a review that lands after the check is read
// is then still collected, never missed behind an already-finished check.
// Right after a push GitHub has no checks yet and gh exits non-zero: read that as no CodeRabbit check.
const checks = (() => {
  try {
    return gh("pr", "checks", n, "--json", "name,state");
  } catch (e) {
    if (/no checks reported/.test(String(e.stderr))) return [];
    throw e;
  }
})();
const check = checks.find((c) => c.name === "CodeRabbit");
const pages = (path) => gh("api", "--paginate", "--slurp", path).flat();
const comments = pages(`repos/${owner}/${name}/issues/${n}/comments`).filter((c) => isBotRest(c.user));
const reviews = pages(`repos/${owner}/${name}/pulls/${n}/reviews`).filter((r) => isBotRest(r.user));

// Follow the cursor: one page of 100 can hide an open thread behind resolved ones.
const threads = [];
for (let after = null; ; ) {
  const page = gh(
    "api", "graphql", "-F", `owner=${owner}`, "-F", `name=${name}`, "-F", `n=${n}`,
    ...(after ? ["-f", `after=${after}`] : []), "-f",
    `query=query($owner:String!,$name:String!,$n:Int!,$after:String){repository(owner:$owner,name:$name){pullRequest(number:$n){
      reviewThreads(first:100,after:$after){pageInfo{hasNextPage endCursor}
        nodes{isResolved path line comments(first:1){nodes{author{login __typename} databaseId body}}}}}}}`,
  ).data.repository.pullRequest.reviewThreads;
  threads.push(...page.nodes.filter((t) => !t.isResolved && isBotGql(t.comments.nodes[0]?.author)));
  if (!page.pageInfo.hasNextPage) break;
  after = page.pageInfo.endCursor;
}

// Findings in a review body: rows under a severity badge in its "Actionable comments" part.
// Rows that link to an inline thread ("actionable-inline") are covered by the threads above.
// Critical and Major rows of the head's review are body-only findings (state done-found).
// With the quiet profile, Minor and Trivial findings are folded in here ("cr-comment" rows):
// they are listed as folded and don't change the state. Rows of the latest review, when the
// head has moved past it, are listed as earlier-review so they stay visible.
const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "")
  .replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
  .replace(/\n\s*\n+/g, "\n").trim();
const headReviews = reviews.filter((r) => r.commit_id === head);
const rowsOf = (r) => {
  const actionable = r.body.split(/^## Actionable comments/m)[1]
    ?.split(/^---$|^> \[!NOTE\]|<!-- This is an auto-generated comment/m)[0] ?? "";
  const rows = [];
  for (const section of actionable.split("<details>").slice(1)) {
    const severity = section.match(/alt="([A-Za-z]+)"/)?.[1] ?? "?";
    for (const row of section.split("<li>").slice(1)) {
      if (row.includes("actionable-inline")) continue;
      rows.push({ severity, review: r.id, commit: r.commit_id, text: strip(row.split(/<\/li>|<\/ol>/)[0]) });
    }
  }
  return rows;
};
const blocking = (f) => /^(Critical|Major)$/i.test(f.severity);
const latest = reviews.filter((r) => /^## Actionable comments/m.test(r.body)).at(-1);
const rows = latest ? rowsOf(latest) : [];
const onHead = latest?.commit_id === head;
const bodyFindings = onHead ? rows.filter(blocking) : [];
const folded = onHead ? rows.filter((f) => !blocking(f)) : [];
const fromEarlier = onHead ? [] : rows;

// A clean review can post no review object at all: the walkthrough comment then says
// "No actionable comments were generated" and names the last commit it covered ("up to 5cc15").
const cleanUpTo = comments
  .filter((c) => /No actionable comments were generated/i.test(c.body))
  .map((c) => c.body.match(/Merge Risk:[^\n]*?up to\s*(?:<code>|`)?([0-9a-f]{5,40})/i)?.[1])
  .filter(Boolean);
const cleanOnHead = cleanUpTo.some((sha) => head.startsWith(sha));
const reviewedHead = headReviews.length > 0 || cleanOnHead;
let state;
// A push during collection makes everything above describe an older head.
if (headNow() !== head) state = "stale";
else if (check && ["PENDING", "QUEUED", "IN_PROGRESS"].includes(check.state)) state = "running";
// The first review can run for minutes with no check yet; the walkthrough comment says so meanwhile.
else if (comments.some((c) => /^>\s*Currently processing new changes in this PR/m.test(c.body))) state = "running";
else if (reviewedHead) state = threads.length || bodyFindings.length ? "done-found" : "done-clean";
else if (comments.some((c) => /rate limit/i.test(c.body))) state = "quota";
// Reviewed an earlier commit only: later pushes are not re-reviewed, by design.
else if (reviews.length || cleanUpTo.length) state = threads.length ? "done-found" : "earlier";
else state = "none";

const last = reviews.at(-1)?.commit_id ?? cleanUpTo.at(-1);
console.log(state);
console.log(`head ${head.slice(0, 12)}, last reviewed ${last ? last.slice(0, 12) : "never"}, check ${check?.state ?? "none"}`);
if (state === "none" && comments.some((c) => /does not receive automatic reviews/i.test(c.body))) {
  console.log('auto-review off (fewer than 10 stars): CodeRabbit still applies; ask with "@coderabbitai review"');
}
for (const t of threads) {
  const c = t.comments.nodes[0];
  const title = c.body.match(/\*\*([^*\n]{8,200})\*\*\s*\n/g)?.at(-1)?.replace(/\*\*/g, "").trim() ?? "";
  console.log(`\n--- thread ${t.path}:${t.line ?? "?"} (comment ${c.databaseId})\n${title}\n${strip(c.body)}`);
}
for (const f of bodyFindings) {
  console.log(`\n--- body-only ${f.severity} (review ${f.review}, no thread)\n${f.text}`);
}
for (const f of folded) {
  console.log(`\n--- folded ${f.severity} (review ${f.review})\n${f.text}`);
}
for (const f of fromEarlier) {
  console.log(`\n--- earlier-review ${f.severity} (review ${f.review} of ${f.commit.slice(0, 12)}; check it was triaged)\n${f.text}`);
}
