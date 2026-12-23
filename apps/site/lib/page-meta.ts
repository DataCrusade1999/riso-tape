import type { Metadata } from "next";
import type { SiteTheme } from "./theme-layout";

/** The site's public address: also the package's `homepage`, and in scripts/check-site.mjs. */
export const SITE = "https://riso-tape.ashutosh-pandey.is-a.dev";

/** What a root layout sets for every page under it. */
export const layoutMeta = (theme: SiteTheme) => ({
  metadataBase: new URL(SITE),
  icons: { icon: { url: `/favicon-${theme}.svg`, type: "image/svg+xml" } },
});

/**
 * One page's title, description, address and share picture. Every page calls it itself:
 * a canonical address set in a layout would be inherited by all the pages under it.
 */
export function pageMeta({ theme = "overprint", path, title, description }: { theme?: SiteTheme; path: string; title: string; description: string }) {
  const image = { url: `/share-${theme}.png`, width: 1200, height: 630, alt: `The riso-tape site in its ${theme[0]!.toUpperCase()}${theme.slice(1)} theme` };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "riso-tape", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image" },
  } satisfies Metadata;
}
