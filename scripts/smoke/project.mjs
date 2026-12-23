// Builds the projects the site's editor made, as a person who downloaded one would (#358):
//
//   node scripts/smoke/project.mjs <tarball> <zip>...
//
// The version a project pins may not be on npm yet, so the package comes from the tarball.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { stripVTControlCharacters } from "node:util";

const [tarball, ...zips] = process.argv.slice(2);
if (!tarball || zips.length === 0) {
  console.error("usage: node scripts/smoke/project.mjs <tarball> <zip>...");
  process.exit(2);
}
for (const zip of zips) {
  const dir = mkdtempSync(join(tmpdir(), "riso-project-"));
  execFileSync("unzip", ["-q", resolve(zip), "-d", dir]);
  const cwd = join(dir, "riso-tape-example");
  const pkg = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
  const pinned = pkg.dependencies["@datacrusade1999/riso-tape"];
  pkg.dependencies["@datacrusade1999/riso-tape"] = `file:${resolve(tarball)}`;
  writeFileSync(join(cwd, "package.json"), JSON.stringify(pkg, null, 2));
  const npm = (...args) => execFileSync("npm", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  npm("install", "--no-audit", "--no-fund");
  npm("run", "typecheck");
  const built = stripVTControlCharacters(npm("run", "build")).split("\n").find((line) => /built in/.test(line));
  console.log(`[project] ${basename(zip)} (pins ${pinned}): ${built?.trim()}`);
}
