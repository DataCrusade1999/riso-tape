import { test } from "node:test";
import assert from "node:assert/strict";
import { ciReporters, summary } from "./test-summary.mjs";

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

test("one row per project, with the suite's name as the heading", () => {
  const text = summary("riso-tape package", [
    mod("node", "test/a.test.mjs", [["a", "passed"], ["b", "skipped"]]),
    mod("react", "src/x.test.tsx", [["c", "passed"]], { ms: 1500 }),
    mod("react", "src/y.test.tsx", [["d", "passed"]], { ms: 700 }),
  ]);
  assert.equal(
    text,
    [
      "## riso-tape package",
      "",
      "| Project | Files | Passed | Failed | Skipped | Time in tests |",
      "|---|---|---|---|---|---|",
      "| node | 1 | 1 | 0 | 1 | 1.0s |",
      "| react | 2 | 2 | 0 | 0 | 2.2s |",
      "",
      "",
    ].join("\n"),
  );
});

test("a failure is listed with its file, name and first line, and links to the log", () => {
  const text = summary("Showcase site", [mod("", "test/a.test.mjs", [["pages > has | a title", "failed", "expected 1\nto be 2"]])], [], "https://example.com/run/1");
  assert.match(text, /\| tests \| 1 \| 0 \| 1 \| 0 \|/);
  assert.match(text, /### Failed\n\n- `test\/a\.test\.mjs`: `pages > has \| a title`\n {2}`expected 1`\n\n\[Open the log\]\(https:\/\/example\.com\/run\/1\)/);
});

test("a file that never ran and an error outside a test both show", () => {
  const text = summary("x", [mod("node", "test/b.test.mjs", [], { errors: [{ message: "Cannot find module" }] })], [{ message: "boom" }]);
  assert.match(text, /- `test\/b\.test\.mjs`: did not run\n {2}`Cannot find module`/);
  assert.match(text, /- Outside a test\n {2}`boom`/);
});

test("outside GitHub Actions the config is left alone, so Vitest keeps its own reporters", () => {
  assert.deepEqual(ciReporters("x", {}), {});
  assert.equal(ciReporters("x", { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: "s.md" }).reporters.length, 3);
});
