import type { ReactNode } from "react";
import { layoutMeta } from "../../lib/page-meta";
import { ThemeLayout } from "../../lib/theme-layout";

export const metadata = layoutMeta("overprint");

export default function Layout({ children }: { children: ReactNode }) {
  return <ThemeLayout theme="overprint">{children}</ThemeLayout>;
}
