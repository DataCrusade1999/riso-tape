// What the two review scripts read out of the bots' comments. No network, so
// .github/scripts/review-state.test.mjs can hold it to real comments.

const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "")
  .replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
  .replace(/\n\s*\n+/g, "\n").trim();

const HEADING = /^## (?:Actionable|Review) comments/m;
const SEVERITY = /^(?:Critical|Major|Minor|Trivial)$/i;

/** Whether a CodeRabbit review's body has a list of findings. */
export const hasFindings = (review) => HEADING.test(review.body);

/**
 * The findings in a CodeRabbit review's body. Rows that link to an inline thread are left out, as the threads
 * hold them. The severity is the badge over the rows or, where that says only "Additional comments" (the layout
 * since 2026-12), the word in the row.
 */
export function rowsOf(review) {
  const list = review.body.split(HEADING)[1]?.split(/^---$|^> \[!NOTE\]|<!-- This is an auto-generated comment/m)[0] ?? "";
  const rows = [];
  for (const section of list.split("<details>").slice(1)) {
    const badge = section.match(/alt="([A-Za-z ]+)"/)?.[1] ?? "?";
    for (const row of section.split("<li>").slice(1)) {
      if (row.includes("actionable-inline")) continue;
      const word = SEVERITY.test(badge) ? null : row.match(/<strong>(Critical|Major|Minor|Trivial)<\/strong>/i)?.[1];
      rows.push({ severity: word ?? badge, review: review.id, commit: review.commit_id, text: strip(row.split(/<\/li>|<\/ol>/)[0]) });
    }
  }
  return rows;
}

/** CodeRabbit's notice that it has no review left to give. It edits its comment, so an old notice goes away. */
export const outOfReviews = (comment) => /rate limit|review limit reached/i.test(comment.body);

/**
 * Codex's state from its comments on a PR, oldest first, and the commit it last finished a review of. A run
 * that failed is not a review.
 */
export function codexState(comments, head) {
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
    if (s.status === "completed") {
      reviewed = s.commit_sha;
      if (!s.has_any_findings) cleanBefore = true;
    }
    if (s.status === "failed") state = "failed";
    else if (s.commit_sha !== head) state = "stale";
    else if (s.status !== "completed") state = "running";
    else state = s.has_any_findings ? "done-found" : "done-clean";
  }
  // A clean receipt names the commit it reviewed; the review-state marker can still carry
  // findings from earlier commits, so the receipt wins for the head.
  if (cleanAtHead) state = "done-clean";
  return { state, reviewed, cleanBefore };
}

export { strip };
