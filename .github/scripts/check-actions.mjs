// Fails when a workflow uses an action that is not pinned by a full commit SHA, or whose owner
// is not allowed (CLAUDE.md, .claude/rules/ci.md; #149). Local actions (./...) pass.
// Usage: node .github/scripts/check-actions.mjs [workflow dir]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isAlias, isMap, isScalar, isSeq, LineCounter, parseDocument } from "yaml";

export const ALLOWED_OWNERS = new Set(["actions", "github", "ossf"]);
const SHA = /^[0-9a-f]{40}$/;

/**
 * Problems in one workflow's text, as { line, ref, reason }. The workflow is parsed as YAML (#154),
 * so every form of a key (block, flow, quoted, explicit, anchored) is read the same way, and text
 * inside a `run:` block is never mistaken for a step. Checked: `jobs.<id>.uses` (reusable
 * workflows) and `jobs.<id>.steps[*].uses`.
 */
export function checkWorkflow(text) {
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines, prettyErrors: false });
  const lineOf = (node) => (node?.range ? lines.linePos(node.range[0]).line : 1);
  if (doc.errors.length) return doc.errors.map((e) => ({ line: lines.linePos(e.pos[0]).line, ref: "", reason: `not valid YAML (${e.code})` }));

  const problems = [];
  const resolve = (node) => (isAlias(node) ? node.resolve(doc) : node);
  const keyIs = (pair, name) => isScalar(resolve(pair.key)) && resolve(pair.key).value === name;
  const jobs = resolve(doc.get("jobs", true));
  if (!isMap(jobs)) return problems;
  for (const job of jobs.items) {
    const body = resolve(job.value);
    if (!isMap(body)) continue;
    for (const pair of body.items) {
      if (keyIs(pair, "uses")) check(pair.value);
      const steps = resolve(pair.value);
      if (!keyIs(pair, "steps") || !isSeq(steps)) continue;
      for (const raw of steps.items) {
        const step = resolve(raw);
        if (isMap(step)) for (const p of step.items) if (keyIs(p, "uses")) check(p.value);
      }
    }
  }
  return problems;

  function check(raw) {
    const node = resolve(raw);
    const line = lineOf(raw);
    if (!isScalar(node) || typeof node.value !== "string") {
      problems.push({ line, ref: String(node), reason: "uses must be a string" });
      return;
    }
    const ref = node.value;
    if (ref.startsWith("./")) return;
    if (ref.startsWith("docker://")) {
      problems.push({ line, ref, reason: "docker actions are not allowed" });
      return;
    }
    const at = ref.lastIndexOf("@");
    const path = at === -1 ? ref : ref.slice(0, at);
    const version = at === -1 ? "" : ref.slice(at + 1);
    const owner = path.split("/")[0];
    if (!ALLOWED_OWNERS.has(owner)) problems.push({ line, ref, reason: `owner "${owner}" is not allowed` });
    if (!SHA.test(version)) problems.push({ line, ref, reason: "not pinned by a full 40-character commit SHA" });
  }
}

export function checkDir(dir) {
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .flatMap((f) => checkWorkflow(readFileSync(join(dir, f), "utf8")).map((p) => ({ file: join(dir, f), ...p })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = process.argv[2] ?? fileURLToPath(new URL("../workflows", import.meta.url));
  const problems = checkDir(dir);
  for (const p of problems) console.error(`${p.file}:${p.line}: ${p.ref}: ${p.reason}`);
  if (problems.length) {
    console.error(`\n${problems.length} action reference(s) break the pinning rule.`);
    process.exit(1);
  }
  console.log("Every action is pinned by SHA and from an allowed owner.");
}
