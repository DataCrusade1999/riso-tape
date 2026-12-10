// Rebuild before the suite so the tests always read fresh output: the tokens and the ./react and ./three builds,
// since the export test checks every dist/ target in package.json.
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export default function setup() {
  execSync("npm run build", { cwd: fileURLToPath(new URL("..", import.meta.url)), stdio: "pipe" });
}
