import type { MetadataRoute } from "next";
import { PAGES } from "../docs/pages";
import { SITE } from "../lib/page-meta";

export const dynamic = "force-static";

// The last five are built outside this app and copied beside it by scripts/build-site.sh.
const PATHS = ["/", "/bands/", "/gazette/", ...PAGES.map((page) => page.href), "/play/", "/storybook/", "/playground/", "/playground/gazette.html", "/type/", "/grounds/"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `${SITE}${path}` }));
}
