#!/usr/bin/env node
// Reports the CodeRabbit review state of a PR for its current head commit.
// Usage: node .claude/skills/merge-pr/scripts/coderabbit-review.mjs <pr-number>
//
// CodeRabbit reviews every push on its own (unlike Codex), posts a "CodeRabbit"
// check on the head, and files each finding as an inline review thread.
//
// First line is one of:
//   done-clean   the head is reviewed and no CodeRabbit thread is open
//   done-found   the head is reviewed and CodeRabbit threads are open (listed below)
//   running      the CodeRabbit check on the head is still pending
//   stale        no review of the head yet and no check running: comment "@coderabbitai review"
//   quota        CodeRabbit posted a rate-limit notice instead of reviewing
//   none         CodeRabbit has not touched this PR at all
// Open threads follow, one block each, with the comment id to reply to.
import { execFileSync } from "node:child_process";

const n = process.argv[2];
if (!n) throw new Error("usage: coderabbit-review.mjs <pr-number>");
const BOT = "coderabbitai";
const run = (...a) => execFileSync("gh", a, { encoding: "utf8", maxBuffer: 64 << 20 });
const gh = (...a) => JSON.parse(run(...a));
const [owner, name] = gh("repo", "view", "--json", "nameWithOwner").nameWithOwner.split("/");
const head = gh("pr", "view", n, "--json", "headRefOid").headRefOid;
const isBot = (login) => login?.startsWith(BOT);

const pages = (path) => gh("api", "--paginate", "--slurp", path).flat();
const comments = pages(`repos/${owner}/${name}/issues/${n}/comments`).filter((c) => isBot(c.user.login));
const reviews = pages(`repos/${owner}/${name}/pulls/${n}/reviews`).filter((r) => isBot(r.user.login));
const check = gh("pr", "checks", n, "--json", "name,state").find((c) => c.name === "CodeRabbit");

const threads = gh(
  "api", "graphql", "-F", `owner=${owner}`, "-F", `name=${name}`, "-F", `n=${n}`, "-f",
  `query=query($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){pullRequest(number:$n){
    reviewThreads(first:100){nodes{isResolved path line comments(first:1){nodes{author{login} databaseId body}}}}}}}`,
).data.repository.pullRequest.reviewThreads.nodes
  .filter((t) => !t.isResolved && isBot(t.comments.nodes[0]?.author?.login));

const reviewedHead = reviews.some((r) => r.commit_id === head);
let state;
if (!comments.length && !reviews.length && !check) state = "none";
else if (check && ["PENDING", "QUEUED", "IN_PROGRESS"].includes(check.state)) state = "running";
else if (comments.some((c) => /rate limit/i.test(c.body)) && !reviewedHead) state = "quota";
else if (!reviewedHead && !(check && check.state === "SUCCESS")) state = "stale";
else state = threads.length ? "done-found" : "done-clean";

const last = reviews.at(-1)?.commit_id;
console.log(state);
console.log(`head ${head.slice(0, 12)}, last reviewed ${last ? last.slice(0, 12) : "never"}, check ${check?.state ?? "none"}`);
for (const t of threads) {
  const c = t.comments.nodes[0];
  const title = c.body.match(/\*\*([^*\n]{8,200})\*\*\s*\n/g)?.at(-1)?.replace(/\*\*/g, "").trim() ?? "";
  console.log(`\n--- ${t.path}:${t.line ?? "?"} (comment ${c.databaseId})\n${title}\n${c.body.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").trim().slice(0, 1500)}`);
}
