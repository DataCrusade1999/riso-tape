import { ComponentPage } from "../../../../docs/component-page";
import { COMPONENTS } from "../../../../docs/components";
import { DocsPage } from "../../../../docs/docs-page";
import { GUIDES } from "../../../../docs/guides";
import { pageMeta } from "../../../../lib/page-meta";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return [...GUIDES, ...COMPONENTS].map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const page = [...GUIDES, ...COMPONENTS].find((p) => p.slug === slug)!;
  return pageMeta({ path: `/docs/${slug}/`, title: `${page.name} · riso-tape docs`, description: page.lead });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const doc = COMPONENTS.find((c) => c.slug === slug);
  const Body = GUIDES.find((g) => g.slug === slug)?.Body;
  return <DocsPage href={`/docs/${slug}/`}>{doc ? <ComponentPage doc={doc} /> : Body && <Body />}</DocsPage>;
}
