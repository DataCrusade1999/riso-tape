// Fails when a workflow uses an action that is not pinned by a full commit SHA, or whose owner
// is not allowed (CLAUDE.md, .claude/rules/ci.md; #149). Local actions (./...) pass.
// Usage: node .github/scripts/check-actions.mjs [workflow dir]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const ALLOWED_OWNERS = new Set(["actions", "github", "ossf"]);
const SHA = /^[0-9a-f]{40}$/;

/** Problems in one workflow's text, as { line, ref, reason }. */
export function checkWorkflow(text) {
  const problems = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    // A `uses` key at a key position: block style (`uses:`, `- uses:`), flow style (`{ uses: ... }`,
    // `, uses: ...`), with the key quoted or not. Text inside a value (`run: echo uses: x`) is not a key.
    // Forms a line scanner cannot read are refused rather than skipped: write steps in block style.
    if (/^\s*(?:-\s+)?\?(?:\s|$)/.test(raw)) problems.push({ line: i + 1, ref: raw.trim(), reason: "explicit YAML key (?): write the step in block style" });
    for (const m of raw.matchAll(/(?:^\s*(?:-\s+)?|[{,]\s*)["']?uses["']?\s*:\s*["']?([^\s"',}#]+)/g)) check(m[1], i);
  });
  function check(ref, i) {
    if (ref.startsWith("./")) return;
    if (ref.startsWith("docker://")) {
      problems.push({ line: i + 1, ref, reason: "docker actions are not allowed" });
      return;
    }
    const at = ref.lastIndexOf("@");
    const path = at === -1 ? ref : ref.slice(0, at);
    const version = at === -1 ? "" : ref.slice(at + 1);
    const owner = path.split("/")[0];
    if (!ALLOWED_OWNERS.has(owner)) problems.push({ line: i + 1, ref, reason: `owner "${owner}" is not allowed` });
    if (!SHA.test(version)) problems.push({ line: i + 1, ref, reason: "not pinned by a full 40-character commit SHA" });
  }
  return problems;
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
