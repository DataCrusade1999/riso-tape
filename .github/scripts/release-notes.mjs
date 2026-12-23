// Release notes from Conventional Commits (release.yml, #114).
//
//   node .github/scripts/release-notes.mjs <last-tag or ""> <tag> [paths...]
//
// Reads the commits since <last-tag> that touch [paths] (what the package is built
// from) and prints Markdown: breaking subjects first, then every BREAKING CHANGE or
// Migration footer under "Migration notes", then features, fixes and other changes. The
// policy these headings follow is docs/versioning.md. A Migration footer carries a 0.x
// breaking change's note without the major bump a BREAKING CHANGE footer causes.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const TYPE = /^([a-z]+)(\([^)]*\))?(!)?: /;
const FOOTER = /^(?:BREAKING[ -]CHANGE|Migration): ?/;
const BREAKING = /^BREAKING[ -]CHANGE:/m;
// A footer runs until the next known trailer or the end, so prose lines such as
// "Replacement: ..." stay part of the note.
const NEXT_TOKEN =
  /^(?:BREAKING[ -]CHANGE|Migration|Signed-off-by|Co-authored-by|Reviewed-by|Acked-by|Tested-by|Refs|Closes|Fixes)(?:: | #)/i;

/** The BREAKING CHANGE and Migration footers in a commit body, each as one string. */
export function breakingFooters(body) {
  const out = [];
  let current = null;
  for (const line of body.split("\n")) {
    if (FOOTER.test(line)) {
      if (current !== null) out.push(current);
      current = line.replace(FOOTER, "");
    } else if (current !== null && NEXT_TOKEN.test(line)) {
      out.push(current);
      current = null;
    } else if (current !== null) {
      current += `\n${line}`;
    }
  }
  if (current !== null) out.push(current);
  return out.map((f) => f.trim()).filter(Boolean);
}

/** commits: [{ hash, subject, body }], newest first. Returns the notes as Markdown. */
export function releaseNotes(commits, { repo, lastTag, tag } = {}) {
  const parsed = commits.map((c) => {
    const m = c.subject.match(TYPE);
    return {
      ...c,
      type: m?.[1],
      bang: Boolean(m?.[3]) || BREAKING.test(c.body ?? ""),
      text: m ? c.subject.slice(m[0].length) : c.subject,
      footers: breakingFooters(c.body ?? ""),
    };
  });
  const line = (c) => `- ${c.text} (${c.hash})`;
  const out = [];
  const section = (title, rows) => {
    if (rows.length) out.push(`## ${title}`, "", ...rows, "");
  };
  // Breaking: a `!` subject or a BREAKING CHANGE footer. A Migration footer alone (0.x) keeps
  // its commit under its own type and only adds the note.
  const breaking = parsed.filter((c) => c.bang);
  section("Breaking changes", breaking.map(line));
  section(
    "Migration notes",
    parsed.flatMap((c) =>
      c.footers.map((f) => {
        const [first, ...rest] = f.split("\n");
        return [`- **${c.text}** (${c.hash}): ${first}`, ...rest.map((r) => (r.trim() ? `  ${r}` : ""))].join("\n");
      }),
    ),
  );
  const rest = parsed.filter((c) => !breaking.includes(c));
  section("Features", rest.filter((c) => c.type === "feat").map(line));
  section("Fixes", rest.filter((c) => ["fix", "perf", "revert"].includes(c.type)).map(line));
  section(
    "Other changes",
    rest.filter((c) => ["build", "chore", "ci", "docs", "refactor", "style", "test"].includes(c.type)).map(line),
  );
  if (lastTag && repo) out.push(`**Full diff:** https://github.com/${repo}/compare/${lastTag}...${tag}`);
  return `${out.join("\n").trimEnd()}\n`;
}

/** Commits since lastTag touching paths, up to a ref, newest first, as [{ hash, subject, body }]. */
export function readCommits(lastTag, paths, to = "HEAD") {
  const range = lastTag ? `${lastTag}..${to}` : to;
  const log = execFileSync(
    "git",
    ["log", range, "--no-merges", "--full-history", "--pretty=format:%h%x1f%s%x1f%b%x1e", "--", ...paths],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  return log
    .split("\x1e")
    .map((r) => r.replace(/^\n/, ""))
    .filter(Boolean)
    .map((r) => {
      const [hash, subject, body = ""] = r.split("\x1f");
      return { hash, subject, body };
    });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [lastTag, tag, ...paths] = process.argv.slice(2);
  process.stdout.write(releaseNotes(readCommits(lastTag, paths), { repo: process.env.GITHUB_REPOSITORY, lastTag, tag }));
}
