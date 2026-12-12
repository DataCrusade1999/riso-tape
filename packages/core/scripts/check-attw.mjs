// Runs Are the Types Wrong on a tarball packed into a temporary directory (#136). `attw --pack .`
// packed into packages/core and deleted the tarball afterwards, losing a hand-packed one of the
// same version. The .attw.json config is still read from this directory.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const shell = process.platform === "win32";
const dir = mkdtempSync(join(tmpdir(), "riso-attw-"));
try {
  const out = execFileSync("npm", ["pack", "--json", "--pack-destination", dir], { encoding: "utf8", shell });
  const [{ filename }] = JSON.parse(out);
  execFileSync("npx", ["attw", join(dir, filename)], { stdio: "inherit", shell });
} catch (error) {
  if (error.status === undefined) throw error;
  process.exitCode = error.status || 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
