// The one page a CI run ends with (#359): node .github/scripts/report.mjs <dir of result files>
// Reads this run's jobs from GitHub and the suites' results from the files, and writes the job summary.
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { code, failureLine } from "./test-summary.mjs";

/** What each job is, in plain words, in the order they are shown. A job with several runners is one row. */
export const CHECKS = [
  { job: "lint", name: "Lint", what: "Likely mistakes in the code" },
  { job: "core", name: "Package", what: "Types, build, colour contrast, published files and unit tests" },
  { job: "storybook", name: "Storybook", what: "Every component's page builds" },
  { job: "story checks", name: "Components in a browser", what: "Layout, colours, keyboard and motion" },
  { job: "site", name: "Website", what: "Builds from the packed package, and works in three browsers" },
  { job: "consumer smoke", name: "Use in other projects", what: "A Next and a Vite app install and run the package" },
  { job: "playground", name: "Playground", what: "Types, build and 3D size" },
  { job: "dependency review", name: "Dependencies", what: "No new one has a known serious hole" },
  { job: "pr title", name: "Title", what: "It can become a release note" },
  { job: "promotion guard", name: "Release source", what: "Releases come only from `dev`" },
];
const HIDDEN = ["report", "what changed"];

const seconds = (job) => (Date.parse(job.completed_at) - Date.parse(job.started_at)) / 1000;
export const time = (s) => (Math.round(s) < 60 ? `${Math.round(s)} s` : `${Math.floor(Math.round(s) / 60)} min ${Math.round(s) % 60} s`);
const bad = (job) => job.conclusion !== "success" && job.conclusion !== "skipped";
const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

export function report({ jobs, results, size, event }) {
  const rows = [];
  const left = jobs.filter((job) => !HIDDEN.includes(job.name));
  for (const check of [...CHECKS, null]) {
    const mine = check ? left.filter((job) => job.name.startsWith(check.job)) : left.splice(0);
    for (const job of mine) if (check) left.splice(left.indexOf(job), 1);
    // A job this list doesn't know is still shown, by its own name.
    for (const group of check ? [mine] : mine.map((job) => [job])) {
      if (group.length > 0) rows.push({ name: check?.name ?? group[0].name, what: check?.what ?? "", jobs: group, failed: group.filter(bad), ran: group.filter((job) => job.conclusion !== "skipped") });
    }
  }
  const failed = rows.filter((row) => row.failed.length > 0);
  const ran = rows.filter((row) => row.ran.length > 0);
  const quiet = rows.filter((row) => row.ran.length === 0);
  const times = ran.flatMap((row) => row.ran);
  const took = times.length > 0 ? (Math.max(...times.map((job) => Date.parse(job.completed_at))) - Math.min(...times.map((job) => Date.parse(job.started_at)))) / 1000 : 0;

  const out = [failed.length > 0 ? `# ❌ ${count(failed.length, "check")} failed` : "# ✅ Everything passed", "", `${count(ran.length, "check")} in ${time(took)}.`, ""];

  if (failed.length > 0) {
    out.push("## What failed", "");
    for (const row of failed) {
      out.push(`### ${row.name}`, "");
      for (const job of row.failed) {
        const step = job.steps?.find((s) => s.conclusion === "failure")?.name;
        const how = job.conclusion === "cancelled" ? "was stopped" : job.conclusion === "timed_out" ? "ran out of time" : `failed${step ? ` at ${code(step)}` : ""}`;
        out.push(`- ${job.name} ${how}. [Open the log](${job.html_url})`);
      }
      out.push("");
    }
    const failures = results.flatMap((r) => r.failures.map((f) => ({ ...f, title: r.title })));
    if (failures.length > 0) {
      out.push(`**${count(failures.length, "failing test")}**`, "", ...failures.slice(0, 30).map(failureLine));
      if (failures.length > 30) out.push(`- and ${failures.length - 30} more, in the logs`);
      out.push("");
    }
  }

  out.push("| | Check | What it looks at | Time |", "|:-:|---|---|--:|");
  for (const row of ran) out.push(`| ${row.failed.length > 0 ? "❌" : "✅"} | **${row.name}** | ${row.what} | ${time(Math.max(...row.ran.map(seconds)))} |`);
  out.push("");
  const why = quiet.filter((row) => !["Release source", "Title", "Dependencies"].includes(row.name));
  if (why.length > 0) out.push(`Not run, because ${event === "pull_request" ? "this pull request changes nothing they look at" : "an earlier check failed or nothing they look at changed"}: ${why.map((row) => row.name).join(", ")}.`, "");

  // Suites that ran on several runners add up to one line.
  const suites = new Map();
  for (const r of results) {
    const sum = suites.get(r.title) ?? { passed: 0, failed: 0, skipped: 0 };
    for (const key of Object.keys(sum)) sum[key] += r[key];
    suites.set(r.title, sum);
  }
  if (suites.size > 0) {
    const passed = [...suites.values()].reduce((n, s) => n + s.passed, 0);
    out.push("<details>", `<summary><b>${count(passed, "test")} passed</b></summary>`, "", "| Tests | Passed | Failed | Skipped |", "|---|--:|--:|--:|");
    for (const [title, s] of suites) out.push(`| ${title} | ${s.passed.toLocaleString("en")} | ${s.failed} | ${s.skipped} |`);
    out.push("", "</details>", "");
  }
  if (size) out.push("<details>", "<summary><b>Package size</b></summary>", "", size.replace(/^#+ .*\n+/, "").trim(), "", "</details>", "");
  return `${out.join("\n")}\n`;
}

/** Every file under a folder: each job's results arrive in a folder of their own. */
const files = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).map((f) => join(dir, String(f))) : []);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT, GITHUB_TOKEN, GITHUB_EVENT_NAME, GITHUB_STEP_SUMMARY } = process.env;
  const response = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}/attempts/${GITHUB_RUN_ATTEMPT}/jobs?per_page=100`, { headers: { authorization: `Bearer ${GITHUB_TOKEN}` } });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for this run's jobs`);
  const { jobs } = await response.json();
  const found = files(process.argv[2]);
  const results = found.filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(f, "utf8")));
  const size = found.find((f) => f.endsWith("size.md"));
  const text = report({ jobs, results, size: size && readFileSync(size, "utf8"), event: GITHUB_EVENT_NAME });
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, text);
  else console.log(text);
}
