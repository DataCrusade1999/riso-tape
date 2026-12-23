// Makes a Vercel preview of a branch and waits for it: node .claude/skills/merge-pr/scripts/preview-site.mjs [branch]
// Vercel deploys only main by itself (#406), so this is how a branch gets one. It needs the Vercel CLI, logged in,
// and builds what is on GitHub, not local changes. Exits 1 when the build fails.
import { execFileSync, execSync } from "node:child_process";

const branch = process.argv[2] ?? "dev";
if (!/^[\w./-]+$/.test(branch)) throw new Error(`not a branch name: ${branch}`);
const REPO = "DataCrusade1999/riso-tape";
const PROJECT = "riso-tape";
const TEAM = "team_bSWug4zpM7jfChbYKg7G4PMI";

const gh = (path, jq) => execFileSync("gh", ["api", path, "--jq", jq], { encoding: "utf8" }).trim();
// A shell, as the CLI is a .cmd on Windows. What goes in is made here, from a checked branch name.
const vercel = (path, input) => JSON.parse(execSync(`vercel api "${path}?teamId=${TEAM}"${input ? " -X POST --input -" : ""}`, { encoding: "utf8", input, stdio: ["pipe", "pipe", "inherit"] }));

const sha = gh(`repos/${REPO}/commits/${branch}`, ".sha");
const repoId = Number(gh(`repos/${REPO}`, ".id"));
const { id, url, inspectorUrl } = vercel("/v13/deployments", JSON.stringify({ name: PROJECT, project: PROJECT, gitSource: { type: "github", repoId, ref: branch, sha } }));
console.log(`${branch} (${sha.slice(0, 7)}): https://${url}\nlogs: ${inspectorUrl}`);

let state;
for (let tries = 0; tries < 60 && !["READY", "ERROR", "CANCELED"].includes(state); tries++) {
  await new Promise((done) => setTimeout(done, 10_000));
  state = vercel(`/v13/deployments/${id}`).readyState;
}
console.log(state);
process.exit(state === "READY" ? 0 : 1);
