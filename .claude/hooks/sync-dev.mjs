#!/usr/bin/env node
// Keeps the local `dev` branch in step with origin/dev. Since #46 origin/dev
// only fast-forwards (to main's merge commit after a promotion); before that
// it was force-reset onto main, and the reset and rebase paths below still
// cover any history rewrite. Runs from a Claude Code SessionStart hook, so nobody has to
// do it by hand. Safe to run any time:
//
// - local dev equal to or behind origin/dev: fast-forward;
// - every local commit already upstream (same patch under a new SHA): reset;
// - local commits that are not upstream: rebase them onto origin/dev, which
//   drops the ones already applied. On a conflict, or if uncommitted edits
//   would clash, it changes nothing and reports.
//
// It also sets pull.rebase and rebase.autoStash for this repo when they are
// unset, so a plain `git pull` on dev does the same rebase; a value already
// set in the repo's config is left alone. It prints a line only when it
// changes something or needs attention. Offline or no dev branch: no-op.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const git = (args, opts = {}) => spawnSync("git", args, { encoding: "utf8", ...opts });
const out = (args, opts) => {
  const r = git(args, opts);
  return r.status === 0 ? r.stdout.trim() : null;
};
const say = (msg) => console.log(`[sync-dev] ${msg}`);

// Scoped to riso-tape: the hook is defined in this repo's .claude/settings.json,
// and this check makes the script a no-op in any other repository too.
const origin = out(["remote", "get-url", "origin"]) ?? "";
if (!/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)DataCrusade1999\/riso-tape(\.git)?$/i.test(origin)) process.exit(0);

for (const [key, value] of [["pull.rebase", "true"], ["rebase.autoStash", "true"]]) {
  if (out(["config", "--local", key]) === null) git(["config", "--local", key, value]);
}

// Bounded so an unreachable remote cannot hold session start for the whole hook timeout.
if (git(["fetch", "--quiet", "origin"], { timeout: 15000 }).status !== 0) process.exit(0);
const local = out(["rev-parse", "--verify", "--quiet", "refs/heads/dev"]);
const remote = out(["rev-parse", "--verify", "--quiet", "refs/remotes/origin/dev"]);
if (!local || !remote || local === remote) process.exit(0);

// Any git failure in the checks below stops the script with dev unchanged: reading a
// failure as "not checked out", "no unique commits" or "not an ancestor" could discard work.
const bail = (what) => {
  say(`could not ${what}; dev is unchanged.`);
  process.exit(0);
};

// The worktree that has dev checked out, if any (this one or a linked one).
const findDevDir = () => {
  const list = out(["worktree", "list", "--porcelain"]);
  if (list === null) bail("list worktrees");
  const block = list.split(/\n\n+/).find((b) => /^branch refs\/heads\/dev$/m.test(b));
  return block ? block.match(/^worktree (.+)$/m)[1] : null;
};
const devDir = findDevDir();

// Moves dev from the tip read above (`local`) to `to`, or refuses and changes nothing.
// Another terminal may act while this runs, so every guard is checked right before the move.
// Not checked out: it must still not be checked out anywhere, and update-ref with the old
// value is an atomic compare-and-swap.
// Checked out: the worktree must still be on dev at `local` with nothing staged, and
// `reset --keep` then refuses rather than touch working-tree edits that would conflict.
const moveDev = (to) => {
  const refuse = (why) => ({ status: 1, stderr: why });
  if (!devDir) {
    const now = findDevDir();
    if (now) return refuse(`dev was checked out in ${now} meanwhile`);
    return git(["update-ref", "refs/heads/dev", to, local]);
  }
  if (out(["symbolic-ref", "-q", "HEAD"], { cwd: devDir }) !== "refs/heads/dev") return refuse(`${devDir} no longer has dev checked out`);
  if (out(["rev-parse", "HEAD"], { cwd: devDir }) !== local) return refuse("dev gained a commit meanwhile");
  if (git(["diff", "--cached", "--quiet"], { cwd: devDir }).status !== 0) return refuse(`${devDir} has staged changes`);
  return git(["reset", "--keep", to], { cwd: devDir });
};
const isAncestor = (a, b) => {
  const { status } = git(["merge-base", "--is-ancestor", a, b]);
  if (status !== 0 && status !== 1) bail(`check whether ${a.slice(0, 7)} is an ancestor of ${b.slice(0, 7)}`);
  return status === 0;
};

// Local commits whose patch is not already on origin/dev ("+" lines).
const cherry = out(["cherry", remote, local]);
if (cherry === null) bail("compare local dev with origin/dev");
const unique = cherry.split("\n").filter((l) => l.startsWith("+"));

if (isAncestor(remote, local)) process.exit(0); // only unpushed work on top; leave it

// `git cherry` skips merge commits, so a local merge's own edits would be invisible
// to `unique` and lost by a reset. Leave dev alone if it has any unpushed merge.
const merges = out(["rev-list", "--merges", `${remote}..${local}`]);
if (merges === null) bail("list local dev's merge commits");
if (!isAncestor(local, remote) && merges) {
  say("local dev has merge commits that are not on origin/dev; dev is unchanged. Rebase or reset it yourself.");
  process.exit(0);
}

if (isAncestor(local, remote) || unique.length === 0) {
  const r = moveDev(remote);
  if (r.status === 0) say(`local dev moved to origin/dev (${remote.slice(0, 7)}).`);
  else say(`could not move local dev to origin/dev: ${r.stderr.trim()}`);
  process.exit(0);
}

// Some local commits are not upstream: replay them onto origin/dev in a
// temporary worktree, so uncommitted edits are never stashed or touched. Then
// move dev: a checked-out dev moves with `reset --keep`, which refuses (and
// changes nothing) if the edits would conflict.
const dir = mkdtempSync(join(tmpdir(), "sync-dev-"));
try {
  execFileSync("git", ["worktree", "add", "--quiet", "--detach", dir, local]);
  // Onto the origin/dev commit checked above, not the name, which a concurrent fetch may move.
  const r = git(["rebase", "--no-update-refs", remote], { cwd: dir });
  if (r.status !== 0) {
    git(["rebase", "--abort"], { cwd: dir });
    say(`rebasing ${unique.length} local dev commit(s) onto origin/dev hit a conflict; dev is unchanged. Resolve with \`git rebase origin/dev\` on dev.`);
  } else {
    const rebased = out(["rev-parse", "HEAD"], { cwd: dir });
    const move = moveDev(rebased);
    if (move.status === 0) say(`rebased ${unique.length} local dev commit(s) onto origin/dev.`);
    else say(`rebased dev's commits but could not move dev; it is unchanged: ${move.stderr.trim()}`);
  }
} finally {
  git(["worktree", "remove", "--force", dir]);
  rmSync(dir, { recursive: true, force: true });
}
