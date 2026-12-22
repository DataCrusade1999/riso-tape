// Vitest reporter for CI's job summary (#310): one block per suite, one row per project, and each
// failure by name. It replaces Vitest's own block, which gives every suite the same title.
import { appendFileSync } from "node:fs";

// A code span ends at a backtick, and terminal colours don't belong in Markdown.
const code = (text) => `\`${String(text ?? "").split("\n")[0].replace(/\u001b\[[\d;]*m/g, "").replaceAll("`", "'").trim()}\``;

export function summary(title, modules, unhandled = [], runUrl) {
  const rows = new Map();
  const failed = [];
  for (const m of modules) {
    const name = m.project.name || "tests";
    const row = rows.get(name) ?? { files: 0, passed: 0, failed: 0, skipped: 0, ms: 0 };
    rows.set(name, row);
    row.files += 1;
    row.ms += m.diagnostic().duration;
    for (const error of m.errors()) failed.push(`- ${code(m.relativeModuleId)}: did not run\n  ${code(error.message)}`);
    for (const t of m.children.allTests()) {
      const { state, errors } = t.result();
      if (state in row) row[state] += 1;
      if (state === "failed") failed.push(`- ${code(m.relativeModuleId)}: ${code(t.fullName)}\n  ${code(errors?.[0]?.message)}`);
    }
  }
  for (const error of unhandled) failed.push(`- Outside a test\n  ${code(error.message)}`);
  const lines = [`## ${title}`, "", "| Project | Files | Passed | Failed | Skipped | Time in tests |", "|---|---|---|---|---|---|"];
  for (const [name, r] of rows) lines.push(`| ${name} | ${r.files} | ${r.passed} | ${r.failed} | ${r.skipped} | ${(r.ms / 1000).toFixed(1)}s |`);
  lines.push("");
  if (failed.length > 0) {
    lines.push("### Failed", "", ...failed, "");
    if (runUrl) lines.push(`[Open the log](${runUrl})`, "");
  }
  return `${lines.join("\n")}\n`;
}

/**
 * Spread into a Vitest `test` config: adds the summary in GitHub Actions. Elsewhere it is empty,
 * because `reporters: undefined` would switch every reporter off.
 */
export function ciReporters(title, env = process.env) {
  if (!env.GITHUB_ACTIONS || !env.GITHUB_STEP_SUMMARY) return {};
  const runUrl = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
  const own = { onTestRunEnd: (modules, unhandled) => appendFileSync(env.GITHUB_STEP_SUMMARY, summary(title, modules, unhandled, runUrl)) };
  return { reporters: ["default", ["github-actions", { jobSummary: { enabled: false } }], own] };
}
