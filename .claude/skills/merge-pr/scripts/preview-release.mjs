#!/usr/bin/env node
// Previews what merging dev into main will release, by running the
// "Determine next version" step of .github/workflows/release.yml against
// origin/dev in a temporary detached worktree. Running the workflow's own
// step (not a copy of its rules) keeps the preview from drifting.
//
// Usage: node .claude/skills/merge-pr/scripts/preview-release.mjs [ref]
//   ref defaults to origin/dev. Prints the step's log and its outputs.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ref = process.argv[2] ?? "origin/dev";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const root = git("rev-parse", "--show-toplevel");

git("fetch", "--quiet", "--tags", "origin");

const yml = readFileSync(join(root, ".github/workflows/release.yml"), "utf8");
const step = yml.match(/- name: Determine next version\n[\s\S]*?\n {8}run: \|\n((?: {10}.*\n|\n)+)/);
if (!step) throw new Error('No "Determine next version" step with a run block in release.yml');
const script = step[1].replace(/^ {10}/gm, "");
const pkgPaths = yml.match(/^ {2}PKG_PATHS: (.+)$/m)?.[1];
if (!pkgPaths) throw new Error("No top-level env PKG_PATHS in release.yml");

const dir = mkdtempSync(join(tmpdir(), "riso-release-preview-"));
const work = join(dir, "tree");
const out = join(dir, "output");
writeFileSync(out, "");
writeFileSync(join(dir, "step.sh"), script);
git("worktree", "add", "--quiet", "--detach", work, ref);
try {
  const run = spawnSync("bash", [join(dir, "step.sh")], {
    cwd: work,
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: out, PKG_PATHS: pkgPaths },
  });
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  if (run.status !== 0) process.exit(run.status ?? 1);
  console.log(`--- outputs for ${ref} (${git("rev-parse", "--short", ref)})`);
  process.stdout.write(readFileSync(out, "utf8"));
} finally {
  git("worktree", "remove", "--force", work);
  rmSync(dir, { recursive: true, force: true });
}
