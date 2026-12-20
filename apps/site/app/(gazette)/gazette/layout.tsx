import type { ReactNode } from "react";
import { ThemeLayout } from "../../../lib/theme-layout";

export const metadata = { title: "Gazette · riso-tape" };

export default function Layout({ children }: { children: ReactNode }) {
  return <ThemeLayout theme="gazette">{children}</ThemeLayout>;
}
