import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

export interface PageProps extends ComponentProps<"div"> {
  /** Element to render. Use "main" for the page's one main landmark. Default "div". */
  as?: "div" | "main" | "section";
  /** Keep the 2200px content box on ultra-wide screens. Default true; false lets content run the full width. */
  ceiling?: boolean;
  /** The page has a BottomBar: below 900px it adds the bar's height and the safe area to the bottom padding. Default false. */
  bottomBar?: boolean;
}

/**
 * The page frame (DESIGN.md 2.10): a fluid page margin, clamp(16px, 3.5vw, 64px) and a flat
 * 16px at 600px and below, 72px bottom padding, and a centred 2200px content box. Server-safe.
 */
export function Page({ as: Tag = "div", ceiling = true, bottomBar = false, className, children, ...rest }: PageProps): JSX.Element {
  const El = Tag as "div";
  return (
    <El
      {...rest}
      className={cx("rt-page", className)}
      data-ceiling={ceiling ? undefined : "false"}
      data-bottom-bar={bottomBar ? "" : undefined}
    >
      <div className="rt-page__box">{children}</div>
    </El>
  );
}
