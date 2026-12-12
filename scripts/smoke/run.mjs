// Consumer smoke (#86, #87): install the packed package into a throwaway app, build it,
// type-check it, and check the result the way a consumer would get it.
//
//   node scripts/smoke/run.mjs <app> <tarball>
//
// <app> is a folder under scripts/smoke (next, vite). It is copied to a temp directory, so
// the repo is never touched and the package resolves from the tarball, not the workspace.
// Each app has a check.mjs exporting check({ dir, tarball, log }) that throws on failure.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const [app, tarballArg] = process.argv.slice(2);
if (!app || !tarballArg) {
  console.error("usage: node scripts/smoke/run.mjs <app> <tarball>");
  process.exit(2);
}
const tarball = resolve(tarballArg);
const template = join(HERE, app);
const dir = mkdtempSync(join(tmpdir(), `riso-smoke-${app}-`));
const log = (msg) => console.log(`[smoke ${app}] ${msg}`);

cpSync(template, dir, { recursive: true, filter: (src) => !/[\\/](node_modules|\.next|dist)([\\/]|$)/.test(src) });
log(`app copied to ${dir}`);

const run = (cmd, args) => {
  log(`$ ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd: dir, stdio: "inherit", shell: process.platform === "win32" });
};

// Each app's own package-lock.json pins the app's graph (#174): npm ci installs exactly that,
// then the tarball is added on top. The package's own dependency ranges (radix-ui) still
// resolve fresh, as they do for a consumer, so the smoke sees what a new install gets.
run("npm", ["ci", "--no-audit", "--no-fund"]);
run("npm", ["install", "--no-audit", "--no-fund", tarball]);
run("npm", ["run", "build"]);
run("npx", ["tsc", "--noEmit"]);
// The package's own declarations with skipLibCheck off, when the app has that config.
if (existsSync(join(dir, "tsconfig.pkg.json"))) run("npx", ["tsc", "-p", "tsconfig.pkg.json"]);

const { check } = await import(pathToFileURL(join(template, "check.mjs")).href);
await check({ dir, tarball, log });
log("all checks passed");
