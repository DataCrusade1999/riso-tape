"use client";
import { type ComponentProps, type JSX, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { cx } from "../internal/cx";
import { type FieldCommon, FieldShell } from "./field-shell";

export interface TextAreaProps extends FieldCommon, ComponentProps<"textarea"> {
  /** Grow with the text instead of scrolling. Default false. */
  autoGrow?: boolean;
  /** Class on the wrapper. Use textAreaClassName for the textarea itself. */
  className?: string;
  textAreaClassName?: string;
}

const useIsoLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

/** Multi-line text field (DESIGN.md 3.4, plan 3.4); the same label, helper and error rules as TextField. */
export function TextArea({
  label,
  helper,
  error,
  loading = false,
  requiredLabel,
  autoGrow = false,
  className,
  textAreaClassName,
  id,
  required,
  onInput,
  ref,
  "aria-describedby": describedBy,
  ...rest
}: TextAreaProps): JSX.Element {
  const invalid = error !== undefined && error !== null && error !== false && error !== "";
  const inner = useRef<HTMLTextAreaElement | null>(null);
  const grow = useCallback(() => {
    const el = inner.current;
    if (!autoGrow || !el) return;
    el.style.blockSize = "auto";
    // border-box: scrollHeight leaves out the borders, so add them back (offset minus client).
    el.style.blockSize = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [autoGrow]);
  useIsoLayoutEffect(grow, [grow, rest.value]);
  // A narrower field wraps more lines: re-measure when the width changes (height changes are ours).
  useEffect(() => {
    const el = inner.current;
    if (!autoGrow || !el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      grow();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [autoGrow, grow]);

  const setRef = (el: HTMLTextAreaElement | null) => {
    inner.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  return (
    <FieldShell
      kind="textarea"
      label={label}
      helper={helper}
      error={error}
      loading={loading}
      required={required}
      requiredLabel={requiredLabel}
      className={className}
      describedBy={describedBy}
      id={id}
    >
      {(ids) => (
        <textarea
          {...rest}
          ref={setRef}
          id={ids.id}
          required={required}
          className={cx("rt-field__input", textAreaClassName)}
          data-auto-grow={autoGrow ? "" : undefined}
          aria-invalid={invalid || undefined}
          aria-busy={loading || undefined}
          aria-describedby={ids.describedBy}
          onInput={(event) => {
            grow();
            onInput?.(event);
          }}
        />
      )}
    </FieldShell>
  );
}
