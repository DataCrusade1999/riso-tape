import type { ReactNode } from "react";
import { layoutMeta } from "../../lib/page-meta";
import { ThemeLayout } from "../../lib/theme-layout";

export const metadata = {
  ...layoutMeta("overprint"),
  // Proves to Google Search Console that the site is ours. Removing it ends the verification.
  verification: { google: "AfOcjmvL4fhsKeXVUX6uBflYyqtM-PNolEiypklzCK8" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <ThemeLayout theme="overprint">{children}</ThemeLayout>;
}
