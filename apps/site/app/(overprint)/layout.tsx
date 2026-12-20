import type { ReactNode } from "react";
import { ThemeLayout } from "../../lib/theme-layout";

export const metadata = { title: "Overprint · riso-tape", icons: { icon: { url: "/favicon-overprint.svg", type: "image/svg+xml" } } };

export default function Layout({ children }: { children: ReactNode }) {
  return <ThemeLayout theme="overprint">{children}</ThemeLayout>;
}
