"use client";
import { Label } from "radix-ui";
import { type JSX, type ReactNode, useId } from "react";
import { cx } from "../internal/cx";

export interface FieldCommon {
  /** Visible label above the field. Required: a placeholder never replaces it, and it never floats. */
  label: ReactNode;
  /** Helper line under the field (16px, deep), linked by aria-describedby. */
  helper?: ReactNode;
  /** Error message. Its presence sets aria-invalid, the 3px border and the error block. Say what to do: "Enter a full address, like name@example.com." */
  error?: ReactNode;
  /** Busy: aria-busy and a 16px dither square at the right edge. */
  loading?: boolean;
  /** Word added to the label of a required field. Default "required". */
  requiredLabel?: string;
}

interface ShellProps extends FieldCommon {
  required?: boolean;
  className?: string;
  describedBy?: string;
  kind: "input" | "textarea" | "select";
  children: (ids: { id: string; describedBy: string | undefined }) => ReactNode;
  id?: string;
}

/** Label, control slot, helper line and error block, shared by the text controls (plan 3.0). */
export function FieldShell({
  label,
  helper,
  error,
  loading = false,
  required = false,
  requiredLabel = "required",
  className,
  describedBy,
  kind,
  children,
  id: idProp,
}: ShellProps): JSX.Element {
  const base = useId();
  const id = idProp ?? `${base}-control`;
  const helperId = `${base}-helper`;
  const errorId = `${base}-error`;
  const hasError = hasFieldError(error);
  return (
    <div className={cx("rt-field", className)} data-kind={kind} data-invalid={hasError ? "" : undefined}>
      <Label.Root className="rt-field__label" htmlFor={id}>
        {label}
        {required ? <span className="rt-field__required"> ({requiredLabel})</span> : null}
      </Label.Root>
      <div className="rt-field__control" data-loading={loading ? "" : undefined}>
        {children({ id, describedBy: cx(describedBy, helper ? helperId : undefined, hasError ? errorId : undefined) })}
        {loading ? <span className="rt-field__busy" aria-hidden="true" /> : null}
      </div>
      {helper ? (
        <p id={helperId} className="rt-field__helper">
          {helper}
        </p>
      ) : null}
      {hasError ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}

/** True when an `error` prop should show: not undefined, null, false or empty. */
export const hasFieldError = (error: ReactNode): boolean =>
  error !== undefined && error !== null && error !== false && error !== "";

/** The shared error block: 6px bar, sunk fill, triangle glyph, the message. Shared with the form controls. */
export function FieldError({ id, children }: { id: string; children: ReactNode }): JSX.Element {
  return (
    <div id={id} className="rt-error">
      <svg className="rt-error__glyph" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <path d="M9 1.5 17 16H1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M9 7v4M9 12.5v1.5" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span>{children}</span>
    </div>
  );
}
