import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

export interface SectionProps extends ComponentProps<"section"> {
  /** Put the section gap above it: 40px on phones, 56px from 900px, 64px from 1440px, 72px from 1680px. Default true. */
  gap?: boolean;
}

/**
 * A page section with the width-scaled section gap above it. Name it for assistive tech
 * with aria-labelledby pointing at its heading. Server-safe.
 */
export function Section({ gap = true, className, ...rest }: SectionProps): JSX.Element {
  return <section {...rest} className={cx("rt-section", className)} data-gap={gap ? "" : undefined} />;
}
