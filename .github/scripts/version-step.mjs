// release.yml's own "Determine next version" step, as a script to run elsewhere, so a preview of a release
// (.claude/skills/merge-pr) and the site's version (scripts/release-facts.mjs) can't drift from it.
import { readFileSync } from "node:fs";

export function versionStep() {
  const yml = readFileSync(new URL("../workflows/release.yml", import.meta.url), "utf8");
  const step = yml.match(/- name: Determine next version\n[\s\S]*?\n {8}run: \|\n((?: {10}.*\n|\n)+)/);
  if (!step) throw new Error('No "Determine next version" step with a run block in release.yml');
  const pkgPaths = yml.match(/^ {2}PKG_PATHS: (.+)$/m)?.[1];
  if (!pkgPaths) throw new Error("No top-level env PKG_PATHS in release.yml");
  return { script: step[1].replace(/^ {10}/gm, ""), pkgPaths };
}
