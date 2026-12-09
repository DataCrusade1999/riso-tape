import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { checkDir, checkWorkflow } from "./check-actions.mjs";

const sha = "3d3c42e5aac5ba805825da76410c181273ba90b1";

test("a SHA-pinned action from an allowed owner passes", () => {
  assert.deepEqual(checkWorkflow(`steps:\n  - uses: actions/checkout@${sha} # v7.0.1\n`), []);
  assert.deepEqual(checkWorkflow(`    uses: github/codeql-action/upload-sarif@${sha}\n`), []);
  assert.deepEqual(checkWorkflow(`      - uses: "ossf/scorecard-action@${sha}"\n`), []);
});

test("local actions pass", () => {
  assert.deepEqual(checkWorkflow("  - uses: ./.github/actions/setup\n"), []);
});

test("a tag or branch ref fails with its line", () => {
  const p = checkWorkflow(`jobs:\n  a:\n    steps:\n      - uses: actions/checkout@v5\n`);
  assert.equal(p.length, 1);
  assert.equal(p[0].line, 4);
  assert.match(p[0].reason, /40-character/);
  assert.equal(checkWorkflow("  - uses: actions/checkout@main\n").length, 1);
  assert.equal(checkWorkflow("  - uses: actions/checkout\n").length, 1);
  assert.equal(checkWorkflow(`  - uses: actions/checkout@${sha.slice(0, 12)}\n`).length, 1);
});

test("another owner fails even when pinned", () => {
  const p = checkWorkflow(`  - uses: someone/thing@${sha}\n`);
  assert.equal(p.length, 1);
  assert.match(p[0].reason, /owner "someone"/);
});

test("reusable workflows and docker actions are checked", () => {
  assert.equal(checkWorkflow("    uses: someone/repo/.github/workflows/x.yml@v1\n").length, 2);
  assert.equal(checkWorkflow("  - uses: docker://alpine:3\n").length, 1);
});

test("flow-style steps and quoted keys are checked", () => {
  assert.equal(checkWorkflow("      - { uses: actions/checkout@v5 }\n").length, 1);
  assert.equal(checkWorkflow("      - { name: x, uses: actions/checkout@v5 }\n").length, 1);
  assert.equal(checkWorkflow('      - "uses": actions/checkout@v5\n').length, 1);
  assert.equal(checkWorkflow("      - 'uses': someone/thing@v1\n").length, 2);
  assert.deepEqual(checkWorkflow(`      - { uses: actions/checkout@${sha} }\n`), []);
});

test("forms the scanner cannot read are refused", () => {
  const explicit = checkWorkflow("      - ? uses\n        : someone/action@v1\n");
  assert.equal(explicit.length, 1);
  assert.match(explicit[0].reason, /explicit YAML key/);
  assert.equal(checkWorkflow("      ? uses\n      : someone/action@v1\n").length, 1);
});

test("comments and other keys are ignored", () => {
  assert.deepEqual(checkWorkflow("# uses: actions/checkout@v5\n  - run: echo uses: x@y\n"), []);
});

test("the repo's workflows pass", () => {
  assert.deepEqual(checkDir(fileURLToPath(new URL("../workflows", import.meta.url))), []);
});
