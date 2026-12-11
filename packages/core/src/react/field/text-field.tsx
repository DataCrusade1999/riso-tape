"use client";
import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";
import { type FieldCommon, FieldShell } from "./field-shell";

export type { FieldCommon };

export interface TextFieldProps extends FieldCommon, Omit<ComponentProps<"input">, "size"> {
  /** Class on the wrapper (label, field, helper and error). Use inputClassName for the input itself. */
  className?: string;
  inputClassName?: string;
}

/**
 * Single-line text field (DESIGN.md 3.4, plan 3.4). Controlled by the caller's `error`: it does
 * not validate. Show errors after blur or submit, never on the first keystroke.
 */
export function TextField({
  label,
  helper,
  error,
  loading = false,
  requiredLabel,
  className,
  inputClassName,
  id,
  required,
  "aria-describedby": describedBy,
  ...rest
}: TextFieldProps): JSX.Element {
  const invalid = error !== undefined && error !== null && error !== false && error !== "";
  return (
    <FieldShell
      kind="input"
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
        <input
          {...rest}
          id={ids.id}
          required={required}
          className={cx("rt-field__input", inputClassName)}
          aria-invalid={invalid || undefined}
          aria-busy={loading || undefined}
          aria-describedby={ids.describedBy}
        />
      )}
    </FieldShell>
  );
}
