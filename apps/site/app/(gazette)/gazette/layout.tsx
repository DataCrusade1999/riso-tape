import type { ReactNode } from "react";
import { ThemeLayout } from "../../../lib/theme-layout";

export const metadata = { title: "Gazette · riso-tape", icons: { icon: { url: "/favicon-gazette.svg", type: "image/svg+xml" } } };

export default function Layout({ children }: { children: ReactNode }) {
  return <ThemeLayout theme="gazette">{children}</ThemeLayout>;
}
