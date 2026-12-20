import type { ComponentProps, ElementType, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import type { Status } from "../status/glyphs";
import { StatusBadge } from "../status/status-badge";

export interface ToolCardProps extends Omit<ComponentProps<"a">, "title"> {
  title: string;
  description: ReactNode;
  /** A status tag, "locked" (a "Sign in" tag; the card still links, to sign-in) or "error" (Down). */
  status?: Status | "locked" | "error";
  href: string;
  /** A skeleton dither at the final box size. */
  loading?: boolean;
  /** Art inside the 84px dither header. */
  header?: ReactNode;
  /** The link component, such as next/link. Default "a". */
  linkComponent?: ElementType;
  /** "Sign in" tag text. */
  lockedLabel?: string;
  /** For the app's own 3D layer to attach to; no 3D code here. */
  tool?: string;
}

/**
 * ToolCard (plan 3.9): the whole card is one link named by its title (the tag text follows it).
 * A dither header, a 24px 800 title, a 16px description; a 4px navy shadow, lift on hover,
 * press on click. Spanning two tracks (680px and up, on its container) it turns horizontal. A
 * locked tool still links (to sign-in) with a "Sign in" tag: there is no disabled card.
 * Server-safe.
 */
export function ToolCard({ title, description, status, href, loading = false, header, linkComponent: LinkTag = "a", lockedLabel = "Sign in", tool, className, ...rest }: ToolCardProps): JSX.Element {
  if (loading) {
    return (
      <div className={cx("rt-tool-card", className)} data-loading="" aria-hidden="true">
        <span className="rt-tool-card__header" />
        <span className="rt-tool-card__body">
          <span className="rt-tool-card__skeleton" data-w="60" />
          <span className="rt-tool-card__skeleton" data-w="90" />
          <span className="rt-tool-card__skeleton" data-w="75" />
        </span>
      </div>
    );
  }
  const tag =
    status === "locked" ? (
      <span className="rt-tool-card__locked">{lockedLabel}</span>
    ) : status ? (
      <StatusBadge status={status === "error" ? "down" : status} size="chip" />
    ) : null;
  return (
    <LinkTag {...rest} href={href} className={cx("rt-tool-card", className)} data-tool={tool} data-status={status}>
      <span className="rt-tool-card__header">{header}</span>
      <span className="rt-tool-card__body">
        <span className="rt-tool-card__title-row">
          <span className="rt-tool-card__title">{title}</span>
          {tag ? <span className="rt-tool-card__tag"> {tag}</span> : null}
        </span>
        <span className="rt-tool-card__description">{description}</span>
      </span>
    </LinkTag>
  );
}
