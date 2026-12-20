// Fails when the playground's lockfile resolves a different three from the root lockfile, which
// the core tests use (#164): a core-only three bump must also reach the real R3F scene.
import { readFileSync } from "node:fs";

const three = (lock) => JSON.parse(readFileSync(new URL(lock, import.meta.url), "utf8")).packages["node_modules/three"]?.version;
const core = three("../../package-lock.json");
const playground = three("../package-lock.json");
if (!core || core !== playground) {
  console.error(`three differs: root lockfile ${core ?? "none"}, playground lockfile ${playground ?? "none"}. Bump both together.`);
  process.exit(1);
}
console.log(`three ${core} in both lockfiles.`);
