import type { ComponentProps, ElementType, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import type { Status } from "../status/glyphs";
import { StatusBadge } from "../status/status-badge";

export interface TracklistProps extends ComponentProps<"ul"> {
  /** Shows the index column. Off by default. */
  ordered?: boolean;
  /** The bar under the pointer: "ink" (default) prints pink behind the row, "tint" fills it like a selected table row. */
  rowHover?: "ink" | "tint";
}

/** Tracklist (plan 3.10): a list of rows, one link each. Server-safe. */
export function Tracklist({ ordered = false, rowHover = "ink", className, ...rest }: TracklistProps): JSX.Element {
  // role="list" keeps the list announced in Safari, where list-style: none drops it.
  // An ordered Tracklist is an <ol>, so screen readers hear the positions the hidden index shows.
  const hover = rowHover === "tint" ? "tint" : undefined;
  if (ordered) return <ol role="list" {...(rest as ComponentProps<"ol">)} className={cx("rt-tracklist", className)} data-ordered="" data-row-hover={hover} />;
  return <ul role="list" {...rest} className={cx("rt-tracklist", className)} data-row-hover={hover} />;
}

export interface TracklistRowProps extends ComponentProps<"a"> {
  /** In the page's display face (the --rt-display-font input), sized to the cell. */
  name: string;
  /** One line. */
  description: ReactNode;
  status?: Status | "locked";
  /** Shown only in an ordered Tracklist. */
  index?: number;
  /** Full-width rows size the name 46 to 92px with the viewport; otherwise 40 to 64px with the cell. */
  fullWidth?: boolean;
  linkComponent?: ElementType;
  lockedLabel?: string;
  className?: string;
}

/**
 * One row: an `li` holding one link. A pink multiply bar sits behind; on hover it fades in and
 * shifts while the name moves 4px right. The status tag text is part of the link text.
 * Server-safe.
 */
export function TracklistRow({ name, description, status, index, fullWidth = false, linkComponent: LinkTag = "a", lockedLabel = "Sign in", className, ...rest }: TracklistRowProps): JSX.Element {
  return (
    <li className={cx("rt-tracklist__row", className)} data-full={fullWidth ? "" : undefined}>
      <LinkTag {...rest} className="rt-tracklist__link">
        <span className="rt-tracklist__bar" aria-hidden="true" />
        {/* Shown only inside an ordered Tracklist (CSS), so the row needs no context: it stays server-safe. */}
        {index !== undefined ? (
          <span className="rt-tracklist__index" aria-hidden="true">
            {String(index).padStart(2, "0")}
          </span>
        ) : null}
        <span className="rt-tracklist__name">{name}</span>
        <span className="rt-tracklist__meta">
          <span className="rt-tracklist__description">{description}</span>
          {status === "locked" ? (
            <span className="rt-tracklist__locked"> {lockedLabel}</span>
          ) : status ? (
            <>
              {" "}
              <StatusBadge status={status} size="chip" />
            </>
          ) : null}
        </span>
      </LinkTag>
    </li>
  );
}
