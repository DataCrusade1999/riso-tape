// Builds the Next showcase app (apps/site) against a packed riso-tape tarball (#302):
//
//   node scripts/build-site-app.mjs <tarball> <outDir>
//
// Like scripts/smoke/run.mjs, the app is copied to a temp directory so the repo is untouched and
// the package resolves from the tarball, as it does for a consumer. The static export (out/)
// is copied to <outDir>.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { releaseFacts } from "./release-facts.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const [tarballArg, outArg] = process.argv.slice(2);
if (!tarballArg || !outArg) {
  console.error("usage: node scripts/build-site-app.mjs <tarball> <outDir>");
  process.exit(2);
}
const tarball = resolve(tarballArg);
const outDir = resolve(outArg);
const template = join(HERE, "..", "apps", "site");
// The same folders as here, for the one file the app shares with the repo's scripts.
const copy = mkdtempSync(join(tmpdir(), "riso-site-"));
const dir = join(copy, "apps", "site");
const log = (msg) => console.log(`[site app] ${msg}`);

cpSync(template, dir, {
  recursive: true,
  filter: (src) => !/[\\/](node_modules|\.next|out)([\\/]|$)/.test(src),
});

mkdirSync(join(copy, "scripts"));
cpSync(join(HERE, "design-rules.mjs"), join(copy, "scripts", "design-rules.mjs"));
const facts = releaseFacts();
log(`riso-tape ${facts.version}, ${facts.releases.length} releases`);
writeFileSync(join(dir, "release.json"), JSON.stringify(facts));

// The package comes from the tarball, so drop the workspace range first: the install must not
// look for it on the registry.
const pkgPath = join(dir, "package.json");
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
delete pkg.dependencies["@datacrusade1999/riso-tape"];
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

const run = (cmd, args) => {
  log(`$ ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd: dir, stdio: "inherit", shell: process.platform === "win32" });
};

run("npm", ["install", "--no-audit", "--no-fund"]);
run("npm", ["install", "--no-audit", "--no-fund", tarball]);
run("npm", ["run", "build"]);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(dir, "out"), outDir, { recursive: true });
log(`exported to ${outDir}`);
