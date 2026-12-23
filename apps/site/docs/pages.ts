import { COMPONENTS } from "./components";
import { GUIDES } from "./guides";

export interface DocsPage {
  href: string;
  name: string;
  lead: string;
}

const page = ({ slug, name, lead }: { slug: string; name: string; lead: string }): DocsPage => ({ href: `/docs/${slug}/`, name, lead });
const guides = (group: string) => GUIDES.filter((g) => g.group === group).map(page);

/** The docs menu, in reading order. */
export const GROUPS: { name: string; pages: DocsPage[] }[] = [
  { name: "Start", pages: [{ href: "/docs/", name: "Overview", lead: "What riso-tape is, and where everything lives." }, ...guides("Start")] },
  { name: "Foundations", pages: guides("Foundations") },
  { name: "Components", pages: COMPONENTS.map(page) },
  { name: "3D", pages: guides("3D") },
];

export const PAGES = GROUPS.flatMap((g) => g.pages);
