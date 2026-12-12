// Runs Are the Types Wrong on a tarball packed into a temporary directory (#136). `attw --pack .`
// packed into packages/core and deleted the tarball afterwards, losing a hand-packed one of the
// same version. The .attw.json config is still read from this directory.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const shell = process.platform === "win32";
// Through cmd.exe a path with a space (a profile like C:\Users\First Last) would split: quote it.
const arg = (path) => (shell ? `"${path}"` : path);
const dir = mkdtempSync(join(tmpdir(), "riso-attw-"));
try {
  const out = execFileSync("npm", ["pack", "--json", "--pack-destination", arg(dir)], { encoding: "utf8", shell });
  // npm 11 prints an array of packs, npm 12 an object keyed by package name.
  const [{ filename }] = Object.values(JSON.parse(out));
  execFileSync("npx", ["attw", arg(join(dir, filename))], { stdio: "inherit", shell });
} catch (error) {
  if (error.status === undefined) throw error;
  process.exitCode = error.status || 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
