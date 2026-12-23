import { COMPONENTS } from "./components";
import { GUIDES, sections } from "./guides";
import { GROUPS } from "./pages";

export interface SearchEntry {
  href: string;
  label: string;
  group: "Pages" | "Sections" | "Components";
  /** Where it is: the menu group of a page, the page of a section or a component. */
  note?: string;
  /** What else finds it: the sections of a guide, the components on a page. */
  keywords?: string[];
}

/** What the header's search finds (board W9, #384): the docs pages, the sections of the guides and every component by name. */
export function searchEntries(): SearchEntry[] {
  const parts = GUIDES.flatMap((guide) => sections(guide).map(({ id, title }): SearchEntry => ({ href: `/docs/${guide.slug}/#${id}`, label: title, group: "Sections", note: guide.name })));
  const pages = GROUPS.flatMap(({ name, pages }): SearchEntry[] => (name === "Components" ? [] : pages.map((p) => ({ href: p.href, label: p.name, group: "Pages", note: name, keywords: parts.filter((s) => s.note === p.name).map((s) => s.label) }))));
  const components = COMPONENTS.flatMap(({ slug, name, covers }): SearchEntry[] => [
    { href: `/docs/${slug}/`, label: name, group: "Components", keywords: covers },
    ...covers.filter((c) => c !== name).map((c): SearchEntry => ({ href: `/docs/${slug}/#example`, label: c, group: "Components", note: name })),
  ]);
  return [...pages, ...parts, ...components];
}
