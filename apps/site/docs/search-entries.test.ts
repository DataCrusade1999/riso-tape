import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { COMPONENTS } from "./components";
import { GUIDES, sections } from "./guides";
import { PAGES } from "./pages";
import { searchEntries } from "./search-entries";

const entries = searchEntries();
const named = (label: string) => entries.filter((e) => e.label === label).map(({ href, group, note }) => [group, note, href]);

it("finds pages, sections of the guides and components by name, and says where each is", () => {
  expect(named("Themes and grounds")).toEqual([["Pages", "Foundations", "/docs/themes/"]]);
  expect(named("Dark")).toEqual([["Sections", "Themes and grounds", "/docs/themes/#dark"]]);
  expect(named("Button")).toEqual([["Components", undefined, "/docs/button/"]]);
  expect(named("Switch")).toEqual([["Components", "Choices", "/docs/choices/#example"]]);
});

it("has every page and every component once, and no two results to one name and address", () => {
  for (const { href } of PAGES) expect(entries.filter((e) => e.href === href), href).toHaveLength(1);
  for (const name of COMPONENTS.flatMap((c) => c.covers)) expect(entries.some((e) => e.label === name), name).toBe(true);
  expect(new Set(entries.map((e) => `${e.label} ${e.href}`)).size).toBe(entries.length);
  // The command bar tells them apart by these.
  expect(new Set(entries.map((e) => `${e.label}, ${e.note ?? e.group}`)).size).toBe(entries.length);
});

it("reads every section of the guides", () => {
  const files = readdirSync(import.meta.dirname).filter((file) => file.endsWith(".tsx"));
  const written = files.flatMap((file) => [...readFileSync(join(import.meta.dirname, file), "utf8").matchAll(/<Part id="([^"]+)"/g)].map(([, id]) => id!));
  const read = GUIDES.flatMap((g) => sections(g).map((s) => s.id));
  expect(written.length).toBeGreaterThan(15);
  for (const id of written) expect(read).toContain(id);
});
