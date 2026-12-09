import type { JSX, ReactNode } from "react";

export function Box({ children }: { children?: ReactNode }): JSX.Element {
  return <div className="rt-box">{children}</div>;
}
