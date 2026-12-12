import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { checkDir, checkWorkflow } from "./check-actions.mjs";

const sha = "3d3c42e5aac5ba805825da76410c181273ba90b1";
// A workflow whose one job has the given steps (each line indented under `steps:`).
const wf = (steps) => `on: push\njobs:\n  a:\n    runs-on: ubuntu-24.04\n    steps:\n${steps}`;

test("a SHA-pinned action from an allowed owner passes", () => {
  assert.deepEqual(checkWorkflow(wf(`      - uses: actions/checkout@${sha} # v7.0.1\n`)), []);
  assert.deepEqual(checkWorkflow(wf(`      - uses: github/codeql-action/upload-sarif@${sha}\n`)), []);
  assert.deepEqual(checkWorkflow(wf(`      - uses: "ossf/scorecard-action@${sha}"\n`)), []);
});

test("local actions pass", () => {
  assert.deepEqual(checkWorkflow(wf("      - uses: ./.github/actions/setup\n")), []);
});

test("a tag or branch ref fails with its line", () => {
  const p = checkWorkflow(wf("      - uses: actions/checkout@v5\n"));
  assert.equal(p.length, 1);
  assert.equal(p[0].line, 6);
  assert.match(p[0].reason, /40-character/);
  assert.equal(checkWorkflow(wf("      - uses: actions/checkout@main\n")).length, 1);
  assert.equal(checkWorkflow(wf("      - uses: actions/checkout\n")).length, 1);
  assert.equal(checkWorkflow(wf(`      - uses: actions/checkout@${sha.slice(0, 12)}\n`)).length, 1);
});

test("another owner fails even when pinned", () => {
  const p = checkWorkflow(wf(`      - uses: someone/thing@${sha}\n`));
  assert.equal(p.length, 1);
  assert.match(p[0].reason, /owner "someone"/);
});

test("reusable workflows and docker actions are checked", () => {
  assert.equal(checkWorkflow("jobs:\n  a:\n    uses: someone/repo/.github/workflows/x.yml@v1\n").length, 2);
  assert.equal(checkWorkflow(wf("      - uses: docker://alpine:3\n")).length, 1);
});

test("every YAML form of the key is checked", () => {
  assert.equal(checkWorkflow(wf("      - { uses: actions/checkout@v5 }\n")).length, 1);
  assert.equal(checkWorkflow(wf("      - { name: x, uses: actions/checkout@v5 }\n")).length, 1);
  assert.equal(checkWorkflow(wf('      - "uses": actions/checkout@v5\n')).length, 1);
  assert.equal(checkWorkflow(wf("      - 'uses': someone/thing@v1\n")).length, 2);
  assert.deepEqual(checkWorkflow(wf(`      - { uses: actions/checkout@${sha} }\n`)), []);
  // explicit keys, a flow mapping split across lines, and anchors
  assert.equal(checkWorkflow(wf("      - ? uses\n        : someone/action@v1\n")).length, 2);
  assert.equal(checkWorkflow(wf("      - { name: x,\n          uses: actions/checkout@v5 }\n")).length, 1);
  assert.equal(checkWorkflow(wf("      - uses: &pin actions/checkout@v5\n      - uses: *pin\n")).length, 2);
  assert.equal(checkWorkflow("on: push\njobs: { a: { runs-on: x, steps: [ { uses: someone/thing@v1 } ] } }\n").length, 2);
});

test("text in run blocks, comments and other keys is ignored", () => {
  assert.deepEqual(checkWorkflow(wf("      # - uses: actions/checkout@v5\n      - run: |\n          echo uses: x@y\n          - uses: someone/thing@v1\n")), []);
  assert.deepEqual(checkWorkflow(wf("      - with:\n          uses: someone/thing@v1\n        uses: ./local\n")), []);
});

test("invalid YAML fails", () => {
  const p = checkWorkflow(wf("      - uses: a\n        uses: b\n"));
  assert.ok(p.length >= 1);
  assert.match(p[0].reason, /not valid YAML/);
});

test("the repo's workflows pass", () => {
  assert.deepEqual(checkDir(fileURLToPath(new URL("../workflows", import.meta.url))), []);
});
