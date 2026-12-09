#!/usr/bin/env node
// Keeps the local `dev` branch in step with origin/dev. Since #46 origin/dev
// only fast-forwards (to main's merge commit after a promotion); before that
// it was force-reset onto main, and the rebase path below still covers any
// history rewrite. Runs from a Claude Code SessionStart hook, so nobody has to
// do it by hand. Safe to run any time:
//
// - local dev equal to or behind origin/dev: fast-forward;
// - local dev ahead of origin/dev only: leave it;
// - diverged: replay the local commits onto origin/dev. A commit whose change
//   is already upstream ends up empty and is dropped; anything else is kept,
//   even if its patch looks like an upstream one (#26, #29). When every local
//   commit was already upstream, this is a reset to origin/dev. On a conflict,
//   or if uncommitted edits would clash, it changes nothing and reports.
//
// It never moves dev while a rebase of dev is paused in any worktree (#29), and
// moves a checked-out dev while holding the dev ref's lock, so a commit made
// from another terminal at the same moment fails loudly instead of being
// dropped (#25).
//
// It also sets pull.rebase and rebase.autoStash for this repo when they are
// unset, so a plain `git pull` on dev does the same rebase; a value already
// set in the repo's config is left alone. It prints a line only when it
// changes something or needs attention. Offline or no dev branch: no-op.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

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

// Any git failure in the checks below stops the script with dev unchanged: reading a
// failure as "not checked out", "no rebase" or "not an ancestor" could discard work.
const bail = (what) => {
  say(`could not ${what}; dev is unchanged.`);
  process.exit(0);
};

const worktrees = () => {
  const list = out(["worktree", "list", "--porcelain"]);
  if (list === null) bail("list worktrees");
  return list
    .split(/\n\n+/)
    .filter((b) => b.startsWith("worktree "))
    .map((b) => ({
      path: b.match(/^worktree (.+)$/m)[1],
      branch: b.match(/^branch (.+)$/m)?.[1] ?? null,
      lockReason: b.match(/^locked(?: (.*))?$/m)?.[1] ?? null,
    }));
};

// Temporary worktrees are locked with the creating process's id. One whose process is
// gone was left behind by a killed run; one whose process is alive belongs to another
// session starting now and is left alone. `prune` drops registrations whose folder is gone.
const LOCK_PREFIX = "sync-dev pid ";
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};
git(["worktree", "prune"]);
for (const w of worktrees()) {
  if (!w.lockReason?.startsWith(LOCK_PREFIX)) continue;
  const pid = Number(w.lockReason.slice(LOCK_PREFIX.length));
  if (!Number.isInteger(pid) || alive(pid)) continue;
  // Only git removes it: if git refuses (the folder is no longer that worktree), nothing is deleted.
  git(["worktree", "remove", "--force", "--force", w.path]);
}

// Bounded so an unreachable remote cannot hold session start for the whole hook timeout.
if (git(["fetch", "--quiet", "origin"], { timeout: 15000 }).status !== 0) process.exit(0);
const local = out(["rev-parse", "--verify", "--quiet", "refs/heads/dev"]);
const remote = out(["rev-parse", "--verify", "--quiet", "refs/remotes/origin/dev"]);
if (!local || !remote || local === remote) process.exit(0);

// A paused rebase of dev shows its worktree as detached, so it must be looked for
// separately: moving dev under it would make `git rebase --continue` fail.
const rebasingDev = () =>
  worktrees().find((w) =>
    ["rebase-merge/head-name", "rebase-apply/head-name"].some((p) => {
      const file = out(["rev-parse", "--git-path", p], { cwd: w.path });
      if (file === null) bail(`check ${w.path} for a rebase in progress`);
      try {
        return readFileSync(resolve(w.path, file), "utf8").trim() === "refs/heads/dev";
      } catch {
        return false;
      }
    }),
  )?.path ?? null;
const devDir = () => worktrees().find((w) => w.branch === "refs/heads/dev")?.path ?? null;

const busy = rebasingDev();
if (busy) {
  say(`a rebase of dev is paused in ${busy}; dev is unchanged.`);
  process.exit(0);
}

// A run killed between updating the files and committing the ref (moveCheckedOut below)
// leaves dev at its old tip with the index and files at the new one. The pending file,
// written just before the files move, names both tips. If dev still sits at the old tip
// and the index is exactly the new tip's tree, the files are moved back (the same two-tree
// merge, so edits made since are kept, or it refuses) and the move below is retried.
const pendingFile = (dir) => {
  const p = out(["rev-parse", "--git-path", "sync-dev-pending"], { cwd: dir });
  return p === null ? null : resolve(dir, p);
};
{
  const dir = devDir();
  const file = dir && pendingFile(dir);
  let pending = null;
  try {
    pending = file ? readFileSync(file, "utf8").trim().split(" ") : null;
  } catch {}
  const [from, to, pid] = pending ?? [];
  // The run that wrote the record may still be running (two sessions starting at once):
  // its transaction is in flight, not interrupted, so leave it alone.
  if (pending && !(Number(pid) !== process.pid && alive(Number(pid)))) {
    const index = out(["write-tree"], { cwd: dir });
    if (index !== null && index !== out(["rev-parse", `${from}^{tree}`]) && local === from && index === out(["rev-parse", `${to}^{tree}`])) {
      // read-tree would recreate a file deleted since (without staging the deletion), and the
      // retried move would then drop that deletion. Keep the record and let the user decide.
      const moved = new Set((out(["diff", "--name-only", from, to]) ?? "").split("\n"));
      const deleted = (out(["diff", "--name-only", "--diff-filter=D"], { cwd: dir }) ?? "").split("\n").filter((p) => p && moved.has(p));
      if (deleted.length) {
        say(`an earlier run left ${dir}'s files at ${to.slice(0, 7)} while dev is at ${from.slice(0, 7)}, and ${deleted.join(", ")} was deleted since; dev is unchanged. Run \`git read-tree -m -u ${to} ${from}\` there after restoring or committing that deletion.`);
        process.exit(0);
      }
      const r = git(["read-tree", "-m", "-u", to, from], { cwd: dir });
      if (r.status !== 0) {
        say(`an earlier run left ${dir}'s files at ${to.slice(0, 7)} while dev is at ${from.slice(0, 7)}, and moving them back failed: ${r.stderr.trim()}`);
        process.exit(0);
      }
      say(`an earlier run was interrupted; ${dir}'s files are back at dev (${from.slice(0, 7)}).`);
    }
    rmSync(file, { force: true });
  }
}
const checkedOut = devDir();

// Moves a checked-out dev from `local` to `to` inside one ref transaction: updating HEAD
// through its symref makes `prepare` lock both HEAD and the branch it points at, after
// checking that it is still at `local`. With the locks held, HEAD must still point at dev;
// then the index and files are updated (the same
// two-tree merge `reset --keep` does, so clashing edits make it refuse); `commit` then
// moves the ref. A commit attempted elsewhere meanwhile cannot take the lock and fails.
const moveCheckedOut = (dir, to) =>
  new Promise((done) => {
    const tx = spawn("git", ["update-ref", "-m", `sync-dev: move dev to ${to.slice(0, 7)}`, "--stdin"], { cwd: dir });
    let stdout = "";
    let stderr = "";
    let why = null;
    let wrote = false;
    tx.stderr.on("data", (d) => (stderr += d));
    tx.stdout.on("data", (d) => {
      stdout += d;
      if (why !== null || !stdout.includes("prepare: ok")) return;
      if (out(["symbolic-ref", "-q", "HEAD"], { cwd: dir }) !== "refs/heads/dev") why = `${dir} no longer has dev checked out`;
      else if (git(["diff", "--cached", "--quiet"], { cwd: dir }).status !== 0) why = `${dir} has staged changes`;
      else {
        writeFileSync(pendingFile(dir), `${local} ${to} ${process.pid}\n`);
        wrote = true;
        const r = git(["read-tree", "-m", "-u", local, to], { cwd: dir });
        why = r.status === 0 ? "" : r.stderr.trim();
      }
      tx.stdin.end(why === "" ? "commit\n" : "abort\n");
    });
    tx.on("error", (e) => done({ status: 1, stderr: e.message }));
    tx.stdin.on("error", () => {}); // git exited early (a failed check); `close` reports it
    tx.on("close", (code) => {
      // Committed, or aborted before the files moved: nothing to recover. Aborted after
      // they moved (the commit failed): move them back now, as the next run would. Only the
      // record this run wrote is removed; another run's stays for that run to clear.
      if (code !== 0 && why === "") git(["read-tree", "-m", "-u", to, local], { cwd: dir });
      if (wrote) rmSync(pendingFile(dir), { force: true });
      done(code === 0 && why === "" ? { status: 0 } : { status: 1, stderr: why || stderr.trim() || "the ref update failed" });
    });
    tx.stdin.write(`start\nupdate HEAD ${to} ${local}\nprepare\n`);
  });

// Moves dev from the tip read above (`local`) to `to`, or refuses and changes nothing.
// Another terminal may act while this runs, so every guard is checked right before the move.
const moveDev = async (to) => {
  const refuse = (why) => ({ status: 1, stderr: why });
  const paused = rebasingDev();
  if (paused) return refuse(`a rebase of dev was started in ${paused} meanwhile`);
  const now = devDir();
  if (now !== checkedOut) return refuse(`dev was ${now ? `checked out in ${now}` : "switched away from"} meanwhile`);
  // Not checked out: update-ref with the old value is an atomic compare-and-swap.
  if (!now) return git(["update-ref", "-m", `sync-dev: move dev to ${to.slice(0, 7)}`, "refs/heads/dev", to, local]);
  return moveCheckedOut(now, to);
};
const isAncestor = (a, b) => {
  const { status } = git(["merge-base", "--is-ancestor", a, b]);
  if (status !== 0 && status !== 1) bail(`check whether ${a.slice(0, 7)} is an ancestor of ${b.slice(0, 7)}`);
  return status === 0;
};

if (isAncestor(remote, local)) process.exit(0); // only unpushed work on top; leave it

if (isAncestor(local, remote)) {
  const r = await moveDev(remote);
  if (r.status === 0) say(`local dev moved to origin/dev (${remote.slice(0, 7)}).`);
  else say(`could not move local dev to origin/dev: ${r.stderr.trim()}`);
  process.exit(0);
}

// A rebase flattens merges, so a local merge's own edits could be lost. Leave dev alone
// if it has any unpushed merge.
const merges = out(["rev-list", "--merges", `${remote}..${local}`]);
if (merges === null) bail("list local dev's merge commits");
if (merges) {
  say("local dev has merge commits that are not on origin/dev; dev is unchanged. Rebase or reset it yourself.");
  process.exit(0);
}
const count = Number(out(["rev-list", "--count", `${remote}..${local}`]) ?? bail("count local dev's commits"));

// Replay the local commits onto origin/dev in a temporary worktree, so uncommitted edits
// are never stashed or touched. --reapply-cherry-picks keeps a commit whose patch only
// looks like an upstream one (whitespace, or a change re-applied after a revert); a commit
// whose change really is upstream becomes empty and --empty=drop removes it.
const dir = mkdtempSync(join(tmpdir(), "sync-dev-"));
try {
  execFileSync("git", ["worktree", "add", "--quiet", "--lock", "--reason", `${LOCK_PREFIX}${process.pid}`, "--detach", dir, local]);
  // Onto the origin/dev commit checked above, not the name, which a concurrent fetch may move.
  const r = git(["rebase", "--no-update-refs", "--reapply-cherry-picks", "--empty=drop", remote], { cwd: dir });
  if (r.status !== 0) {
    git(["rebase", "--abort"], { cwd: dir });
    say(`rebasing ${count} local dev commit(s) onto origin/dev hit a conflict; dev is unchanged. Resolve with \`git rebase origin/dev\` on dev.`);
  } else {
    const rebased = out(["rev-parse", "HEAD"], { cwd: dir });
    const kept = rebased === null ? null : Number(out(["rev-list", "--count", `${remote}..${rebased}`]));
    const move = rebased === null ? { status: 1, stderr: "could not read the rebased tip" } : await moveDev(rebased);
    if (move.status !== 0) say(`rebased dev's commits but could not move dev; it is unchanged: ${move.stderr.trim()}`);
    else if (kept === 0) say(`local dev's ${count} commit(s) were already on origin/dev; dev moved to origin/dev (${remote.slice(0, 7)}).`);
    else say(`rebased ${kept} local dev commit(s) onto origin/dev${kept < count ? ` (${count - kept} already there were dropped)` : ""}.`);
  }
} finally {
  git(["worktree", "remove", "--force", "--force", dir]);
  rmSync(dir, { recursive: true, force: true });
}
