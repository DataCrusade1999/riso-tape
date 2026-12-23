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
import { versionStep } from "../../../../.github/scripts/version-step.mjs";

const ref = process.argv[2] ?? "origin/dev";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

git("fetch", "--quiet", "--tags", "origin");

const { script, pkgPaths } = versionStep();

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
