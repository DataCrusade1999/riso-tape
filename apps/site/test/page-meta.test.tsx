import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { metadata as bands } from "../app/(bands)/bands/page";
import { metadata as gazette } from "../app/(gazette)/gazette/page";
import { generateMetadata, generateStaticParams } from "../app/(overprint)/docs/[slug]/page";
import { metadata as docs } from "../app/(overprint)/docs/page";
import { metadata as home } from "../app/(overprint)/page";
import sitemap from "../app/sitemap";
import { SITE } from "../lib/page-meta";

const pages = [home, bands, gazette, docs, ...(await Promise.all(generateStaticParams().map((params) => generateMetadata({ params: Promise.resolve(params) }))))];

it("gives every page its own title, description and address", () => {
  for (const pick of [(m: typeof home) => m.title, (m: typeof home) => m.description, (m: typeof home) => m.alternates.canonical]) {
    const values = pages.map(pick);
    expect(values.every(Boolean)).toBe(true);
    expect(new Set(values).size).toBe(pages.length);
  }
});

it("lists every page in the sitemap", () => {
  const listed = sitemap().map((entry) => entry.url);
  for (const page of pages) expect(listed).toContain(`${SITE}${page.alternates.canonical}`);
  expect(new Set(listed).size).toBe(listed.length);
});

it("has the share pictures it names", () => {
  for (const url of new Set(pages.map((m) => m.openGraph.images[0]!.url))) {
    expect(existsSync(new URL(`../public${url}`, import.meta.url)), url).toBe(true);
  }
});
