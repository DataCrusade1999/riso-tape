// The version the site runs and every release's notes, for the site's editor and changelog (#358):
//
//   node scripts/release-facts.mjs        prints them
//
// Both come from git, the way release.yml makes them, and not from GitHub's releases: a promotion builds the
// site and cuts the release at the same time, so the new release isn't there to read yet.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readCommits, releaseNotes } from "../.github/scripts/release-notes.mjs";
import { versionStep } from "../.github/scripts/version-step.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const REPO = "https://github.com/DataCrusade1999/riso-tape.git";
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

/** Release notes as data: [{ title, items }]. A migration note's further lines stay with it. */
export function sections(markdown) {
  const out = [];
  for (const line of markdown.split("\n")) {
    if (line.startsWith("## ")) out.push({ title: line.slice(3), items: [] });
    else if (line.startsWith("- ")) out.at(-1).items.push(line.slice(2).replace(/ \([\da-f]{7,}\)(?=:|$)/, "").replaceAll("**", ""));
    else if (line.startsWith("  ")) out.at(-1).items.push(`${out.at(-1).items.pop()} ${line.trim()}`);
  }
  return out;
}

/** The release this commit is, or will be: the tag on it, or what release.yml would cut. Null: none. */
function nextTag(pkgPaths, script) {
  const here = git("tag", "--points-at", "HEAD", "--list", "v[0-9]*");
  if (here) return null;
  const dir = mkdtempSync(join(tmpdir(), "riso-version-"));
  try {
    writeFileSync(join(dir, "output"), "");
    writeFileSync(join(dir, "step.sh"), script);
    const run = spawnSync("bash", [join(dir, "step.sh")], { cwd: ROOT, encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: join(dir, "output"), PKG_PATHS: pkgPaths } });
    if (run.status !== 0) throw new Error(`release.yml's version step failed: ${run.stderr}`);
    return /^tag=(.+)$/m.exec(readFileSync(join(dir, "output"), "utf8"))?.[1] ?? null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** For readers, so without "Other changes": those are the repo's own. */
const FOR_READERS = ["Breaking changes", "Migration notes", "Features", "Fixes"];

/** { version, releases: [{ version, date, sections }] }, newest first. */
export function releaseFacts() {
  // CI and Vercel clone the last commit or two, without tags.
  if (git("rev-parse", "--is-shallow-repository") === "true") git("fetch", "--quiet", "--unshallow", "--tags", REPO, git("rev-parse", "HEAD"));
  const { script, pkgPaths } = versionStep();
  const paths = pkgPaths.split(" ");
  const tags = git("tag", "--merged", "HEAD", "--list", "v[0-9]*", "--sort=-version:refname").split("\n").filter(Boolean);
  const next = nextTag(pkgPaths, script);
  const all = [...(next ? [{ tag: next, ref: "HEAD" }] : []), ...tags.map((tag) => ({ tag, ref: tag }))];
  const releases = all.map(({ tag, ref }, i) => ({
    version: tag.slice(1),
    date: git("log", "-1", "--format=%cs", ref),
    sections: sections(releaseNotes(readCommits(all[i + 1]?.tag ?? "", paths, ref))).filter(({ title }) => FOR_READERS.includes(title)),
  }));
  if (releases.length === 0) throw new Error("no release found: are the tags here?");
  return { version: releases[0].version, releases };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(releaseFacts(), null, 2));
