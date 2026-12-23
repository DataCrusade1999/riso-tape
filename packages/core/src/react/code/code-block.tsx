"use client";
import { type ComponentProps, type JSX, useId, useRef } from "react";
import { cx } from "../internal/cx";
import { CopyButton } from "./copy-button";

export interface CodeBlockProps extends Omit<ComponentProps<"div">, "children"> {
  /** The code, shown as written and put on the clipboard by the copy button. No highlighting. */
  code: string;
  /** A short name for the snippet ("Install"). With it the block has a caption bar; without it, one row with the copy button at the end of the code (an install command). */
  caption?: string;
  /** "default" is the label bar (an ink strip, a caption bar, a sunk well). "alt" is the inked plate: a solid darkest-ink plate with a caption tab. Default "default". */
  variant?: "default" | "alt";
  /** Long lines wrap, so all of the code shows on a phone: for a command. Default false: they scroll sideways, as code should. */
  wrap?: boolean;
}

/**
 * CodeBlock (issue #306, boards W3): a snippet in a sunk well with a CopyButton as the end cap.
 * Long lines scroll sideways (the well is a focusable region, so the keyboard can scroll it), or
 * wrap with `wrap`.
 * Props in, no fetching, no syntax highlighting. Overprint's strip is blue, Bands' is the five
 * band inks and Gazette has a carbon rule instead; `variant="alt"` picks each theme's second look.
 * Client component (the copy button).
 */
export function CodeBlock({ code, caption, variant = "default", wrap = false, className, ...rest }: CodeBlockProps): JSX.Element {
  const captionId = useId();
  const well = useRef<HTMLPreElement>(null);
  const copy = <CopyButton text={code} selectRef={well} aria-describedby={caption ? captionId : undefined} />;
  const pre = (
    <pre ref={well} className="rt-code__well" tabIndex={wrap ? undefined : 0} {...(caption ? { role: "region", "aria-labelledby": captionId } : {})}>
      <code>{code}</code>
    </pre>
  );
  return (
    <div {...rest} className={cx("rt-code", className)} data-variant={variant === "alt" ? "alt" : undefined} data-bare={caption ? undefined : ""} data-wrap={wrap ? "" : undefined}>
      <span className="rt-code__strip" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </span>
      {caption ? (
        <>
          <div className="rt-code__bar">
            <span id={captionId} className="rt-code__caption">
              {caption}
            </span>
            {copy}
          </div>
          {pre}
        </>
      ) : (
        <div className="rt-code__row">
          {pre}
          {copy}
        </div>
      )}
    </div>
  );
}
