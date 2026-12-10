// Checks the npm tarball before it is attested and released (#113): it holds only dist/,
// README.md, LICENSE and package.json; every export target is in it; and no dev-only package
// is a runtime dependency. Usage: node scripts/check-pack.mjs <tarball.tgz>
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ALLOWED = /^package\/(package\.json|README\.md|LICENSE|dist\/.+)$/;

/** Every file path an `exports` map points at (wildcards and conditions included). */
export function exportTargets(exports) {
  const out = [];
  const walk = (v) => {
    if (typeof v === "string") out.push(v);
    else if (v && typeof v === "object") for (const x of Object.values(v)) walk(x);
  };
  walk(exports);
  return out;
}

/** Errors for a tarball's file list and its package.json. */
export function checkPack(files, pkg) {
  const errors = [];
  for (const f of files) if (!ALLOWED.test(f)) errors.push(`unexpected file in the tarball: ${f}`);
  for (const need of ["package/package.json", "package/README.md", "package/LICENSE"]) {
    if (!files.includes(need)) errors.push(`missing from the tarball: ${need}`);
  }
  for (const target of exportTargets(pkg.exports ?? {})) {
    const path = `package/${target.replace(/^\.\//, "")}`;
    if (path.includes("*")) {
      const [head, tail] = path.split("*");
      if (!files.some((f) => f.startsWith(head) && f.endsWith(tail))) errors.push(`export ${target} matches nothing in the tarball`);
    } else if (!files.includes(path)) {
      errors.push(`export ${target} is missing from the tarball`);
    }
  }
  const dev = new Set(Object.keys(pkg.devDependencies ?? {}));
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    if (dev.has(name)) errors.push(`${name} is both a dependency and a devDependency`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tgz = process.argv[2];
  if (!tgz) {
    console.error("usage: node scripts/check-pack.mjs <tarball.tgz>");
    process.exit(2);
  }
  const files = execFileSync("tar", ["-tzf", tgz], { encoding: "utf8" }).split("\n").filter((f) => f && !f.endsWith("/"));
  const pkg = JSON.parse(execFileSync("tar", ["-xzOf", tgz, "package/package.json"], { encoding: "utf8" }));
  const errors = checkPack(files, pkg);
  if (errors.length) {
    for (const e of errors) console.error(`check-pack: ${e}`);
    process.exit(1);
  }
  console.log(`check-pack: ${files.length} files ok (${pkg.name}@${pkg.version})`);
}
