import type { ReactNode } from "react";
import { ThemeLayout } from "../../../lib/theme-layout";

export const metadata = { title: "Bands · riso-tape" };

export default function Layout({ children }: { children: ReactNode }) {
  return <ThemeLayout theme="bands">{children}</ThemeLayout>;
}
