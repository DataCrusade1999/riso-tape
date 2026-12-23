"use client";
import { type JSX, type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../button/button";
import { cx } from "../internal/cx";

export interface ErrorStateProps {
  /** Plain words that blame no one: "We couldn't load the loops". */
  title: string;
  /** What the user can do. */
  body: ReactNode;
  onRetry?: () => void;
  /** Default "Try again". */
  retryLabel?: string;
  homeHref?: string;
  /** Default "Go to the home page". */
  homeLabel?: string;
  /** A mono error code with "Copy details". */
  code?: string;
  /** Default "Copy details"; "Copied" after copying. */
  copyLabel?: string;
  copiedLabel?: string;
  /** not-found: the same layout without red. */
  variant?: "error" | "not-found";
  /** Default true: focus the heading once on mount, so screen readers read it (it keeps its heading role; an alert role would replace it). */
  focusOnMount?: boolean;
  /** Heading level. Default "h2". */
  as?: "h1" | "h2" | "h3";
  className?: string;
}

/**
 * ErrorState (plan 3.20): a 56px red strip with a triangle, a 2px navy border, a plain heading,
 * what to do, Try again, a link home, and an error code with Copy details. not-found drops the
 * red. Focus moves to the heading once on mount. Client component.
 */
export function ErrorState({
  title,
  body,
  onRetry,
  retryLabel = "Try again",
  homeHref,
  homeLabel = "Go to the home page",
  code,
  copyLabel = "Copy details",
  copiedLabel = "Copied",
  variant = "error",
  focusOnMount = true,
  as: Heading = "h2",
  className,
}: ErrorStateProps): JSX.Element {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
  }, [focusOnMount]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // No clipboard (permissions, insecure context): the code stays visible to copy by hand.
    }
  };

  return (
    <section className={cx("rt-error-state", className)} data-variant={variant}>
      {variant === "error" ? (
        <div className="rt-error-state__strip" aria-hidden="true">
          <svg viewBox="0 0 16 16" focusable="false">
            <path d="M8 1 15 14H1z" fill="currentColor" />
          </svg>
        </div>
      ) : null}
      <div className="rt-error-state__main">
        <Heading ref={headingRef} className="rt-error-state__title" tabIndex={-1}>
          {title}
        </Heading>
        <div className="rt-error-state__body">{body}</div>
        {onRetry || homeHref ? (
          <div className="rt-error-state__actions">
            {onRetry ? (
              <Button variant="primary" onClick={onRetry}>
                {retryLabel}
              </Button>
            ) : null}
            {homeHref ? (
              <a className="rt-link" href={homeHref}>
                {homeLabel}
              </a>
            ) : null}
          </div>
        ) : null}
        {code ? (
          <div className="rt-error-state__details">
            <code className="rt-error-state__code">{code}</code>
            <Button variant="ghost" onClick={() => void copy()}>
              <span aria-live="polite">{copied ? copiedLabel : copyLabel}</span>
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
