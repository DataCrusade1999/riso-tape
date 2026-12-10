import { test } from "node:test";
import assert from "node:assert/strict";
import { breakingFooters, releaseNotes } from "./release-notes.mjs";

const c = (hash, subject, body = "") => ({ hash, subject, body });

test("sections come in order and strip the type prefix", () => {
  const notes = releaseNotes(
    [
      c("a1", "docs(status): note"),
      c("b2", "fix(react): focus ring offset"),
      c("c3", "feat(react): Button"),
      c("d4", "feat(tokens)!: remove ink.old"),
    ],
    { repo: "o/r", lastTag: "v0.3.0", tag: "v1.0.0" },
  );
  assert.equal(
    notes,
    [
      "## Breaking changes",
      "",
      "- remove ink.old (d4)",
      "",
      "## Features",
      "",
      "- Button (c3)",
      "",
      "## Fixes",
      "",
      "- focus ring offset (b2)",
      "",
      "## Other changes",
      "",
      "- note (a1)",
      "",
      "**Full diff:** https://github.com/o/r/compare/v0.3.0...v1.0.0",
      "",
    ].join("\n"),
  );
});

test("a BREAKING CHANGE footer lands under Migration notes, and its commit under Breaking changes", () => {
  const notes = releaseNotes([
    c("e5", "feat(react): rename tone to variant", "Why.\n\nBREAKING CHANGE: Chip `tone` is now `variant`.\nSearch for tone=.\nSigned-off-by: A <a@b.c>"),
  ]);
  assert.match(notes, /## Breaking changes\n\n- rename tone to variant \(e5\)\n/);
  assert.match(notes, /## Migration notes\n\n- \*\*rename tone to variant\*\* \(e5\): Chip `tone` is now `variant`\.\n  Search for tone=\.\n/);
  assert.doesNotMatch(notes, /## Features/);
  assert.doesNotMatch(notes, /Signed-off-by/);
});

test("no full-diff link on the first release, and unknown types are left out", () => {
  const notes = releaseNotes([c("f6", "feat: first"), c("g7", "Merge branch x")], { repo: "o/r", lastTag: "", tag: "v0.1.0" });
  assert.equal(notes, "## Features\n\n- first (f6)\n");
});

test("a Migration footer (0.x) adds the note but keeps the commit under its type", () => {
  const notes = releaseNotes([c("h8", "feat(react): rename tone", "Migration: Chip `tone` is now `variant`.\nReplacement: use variant.")]);
  assert.doesNotMatch(notes, /## Breaking changes/);
  assert.match(notes, /## Migration notes\n\n- \*\*rename tone\*\* \(h8\): Chip `tone` is now `variant`\.\n  Replacement: use variant\.\n/);
  assert.match(notes, /## Features\n\n- rename tone \(h8\)\n/);
});

test("breakingFooters reads both spellings, several footers and stops at the next token", () => {
  assert.deepEqual(breakingFooters("BREAKING-CHANGE: one\nRefs #3\nBREAKING CHANGE: two\nmore"), ["one", "two\nmore"]);
  assert.deepEqual(breakingFooters("BREAKING CHANGE: a\nReplacement: b\nSigned-off-by: X <x@y.z>"), ["a\nReplacement: b"]);
  assert.deepEqual(breakingFooters("No footer here.\nbreaking change: lower case is not one"), []);
});
