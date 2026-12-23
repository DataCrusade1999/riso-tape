import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { CHECKS, report, time } from "./report.mjs";

const at = (s) => new Date(Date.UTC(2026, 0, 1) + s * 1000).toISOString();
const job = (name, from, to, conclusion = "success", more = {}) => ({ name, started_at: at(from), completed_at: at(to), conclusion, html_url: `https://example.com/${name[0]}`, ...more });
const suite = (title, passed, failures = []) => ({ title, passed, failed: failures.length, skipped: 0, ms: 1, failures });

test("a good run is one table, its runners in one row, and the tests added up", () => {
  const text = report({
    event: "pull_request",
    jobs: [job("what changed", 0, 5), job("core (build, contrast, test)", 0, 54), job("story checks (1/2)", 40, 130), job("story checks (2/2)", 40, 200), job("site (build, checks)", 0, 0, "skipped"), job("promotion guard", 0, 0, "skipped"), job("report", 200, 205, null)],
    results: [suite("Package", 1200), suite("Components in a browser", 300), suite("Components in a browser", 290)],
    size: "### Package size\n\n| File | Raw |\n",
  });
  assert.match(text, /^# ✅ Everything passed\n\n2 checks in 3 min 20 s\./);
  assert.match(text, /\| ✅ \| \*\*Package\*\* \| .+ \| 54 s \|\n\| ✅ \| \*\*Components in a browser\*\* \| .+ \| 2 min 40 s \|\n\n/);
  assert.match(text, /Not run, because this pull request changes nothing they look at: Website\./);
  assert.match(text, /<b>1,790 tests passed<\/b>/);
  assert.match(text, /\| Components in a browser \| 590 \| 0 \| 0 \|/);
  assert.match(text, /<b>Package size<\/b><\/summary>\n\n\| File \| Raw \|/);
  assert.doesNotMatch(text, /what changed|Release source|\| \*\*report/);
});

test("a bad run opens with what failed, where, and the log", () => {
  const text = report({
    event: "push",
    jobs: [job("lint", 0, 30, "failure", { steps: [{ name: "Set up job", conclusion: "success" }, { name: "Run npm run lint", conclusion: "failure" }] }), job("story checks (1/2)", 0, 60, "timed_out"), job("a new job", 0, 9)],
    results: [suite("Package", 3, [{ where: "a.test.ts", name: "adds up", message: "expected 1" }])],
  });
  assert.match(text, /^# ❌ 2 checks failed/);
  assert.match(text, /### Lint\n\n- lint failed at `Run npm run lint`\. \[Open the log\]\(https:\/\/example\.com\/l\)/);
  assert.match(text, /- story checks \(1\/2\) ran out of time\./);
  assert.match(text, /\*\*1 failing test\*\*\n\n- `a\.test\.ts`: `adds up`<br>`expected 1`/);
  assert.match(text, /\| ❌ \| \*\*Lint\*\*/);
  assert.match(text, /\| ✅ \| \*\*a new job\*\* \|/);
});

test("times read in words", () => {
  assert.deepEqual([time(8.4), time(59.7), time(60), time(202)], ["8 s", "1 min 0 s", "1 min 0 s", "3 min 22 s"]);
});

test("every CI job has its line in the report, and the report waits for them all", () => {
  const { jobs } = parse(readFileSync(new URL("../workflows/ci.yml", import.meta.url), "utf8"));
  const others = Object.entries(jobs).filter(([id]) => id !== "report");
  assert.deepEqual([...jobs.report.needs].sort(), others.map(([id]) => id).sort());
  for (const [id, { name }] of others) if (id !== "changes") assert.ok(CHECKS.some((check) => name.startsWith(check.job)), `${name} is missing from CHECKS`);
});
