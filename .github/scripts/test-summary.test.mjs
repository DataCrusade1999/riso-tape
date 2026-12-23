import { test } from "node:test";
import assert from "node:assert/strict";
import PlaywrightReport, { ciReporters, resultBlock, vitestResult } from "./test-summary.mjs";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const mod = (project, file, results, { ms = 1000, errors = [] } = {}) => ({
  project: { name: project },
  relativeModuleId: file,
  errors: () => errors,
  diagnostic: () => ({ duration: ms }),
  children: {
    *allTests() {
      for (const [fullName, state, message] of results) yield { fullName, result: () => ({ state, errors: message ? [{ message }] : [] }) };
    },
  },
});

test("counts a suite over its files and projects", () => {
  const result = vitestResult("Package", [mod("node", "a.test.mjs", [["a", "passed"], ["b", "skipped"]]), mod("react", "x.test.tsx", [["c", "passed"]], { ms: 1500 })]);
  assert.deepEqual(result, { title: "Package", passed: 2, failed: 0, skipped: 1, ms: 2500, failures: [] });
});

test("a failure keeps its file, name and first line, without terminal colours", () => {
  const result = vitestResult("Package", [mod("", "a.test.mjs", [["pages > has `a`", "failed", "\u001b[31mexpected 1\u001b[0m\nto be 2"]])]);
  assert.deepEqual(result.failures, [{ where: "a.test.mjs", name: "pages > has `a`", message: "expected 1" }]);
  assert.match(resultBlock(result), /0 passed, 1 failed, 0 skipped\n\n- `a\.test\.mjs`: `pages > has 'a'`<br>`expected 1`/);
});

test("a file that never ran and an error outside a test both show", () => {
  const { failures } = vitestResult("x", [mod("node", "b.test.mjs", [], { errors: [{ message: "Cannot find module" }] })], [{ message: "boom" }]);
  assert.deepEqual(failures.map((f) => [f.where, f.name, f.message]), [["b.test.mjs", "did not run", "Cannot find module"], ["", "outside a test", "boom"]]);
});

test("is off outside GitHub Actions", () => {
  assert.deepEqual(ciReporters("x", {}), {});
  assert.equal(ciReporters("x", { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: "s" }).reporters.length, 3);
});

test("Playwright's results are saved for the report, with the browser of a failure", () => {
  const dir = mkdtempSync(join(tmpdir(), "report-"));
  const one = (outcome, message) => ({ outcome: () => outcome, titlePath: () => ["", "webkit", "play.spec.ts", "the seal", "holds"], results: [{ error: { message } }] });
  const reporter = new PlaywrightReport({ title: "Website in a browser" });
  reporter.onBegin({}, { allTests: () => [one("expected"), one("flaky"), one("skipped"), one("unexpected", "Error: no\nmore")] });
  process.env.CI_REPORT_DIR = dir;
  process.env.CI_REPORT_PART = "2";
  reporter.onEnd({ duration: 5 });
  delete process.env.CI_REPORT_DIR;
  delete process.env.CI_REPORT_PART;
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "website-in-a-browser-2.json"), "utf8")), {
    title: "Website in a browser",
    passed: 2,
    failed: 1,
    skipped: 1,
    ms: 5,
    failures: [{ where: "play.spec.ts (webkit)", name: "the seal > holds", message: "Error: no" }],
  });
});
