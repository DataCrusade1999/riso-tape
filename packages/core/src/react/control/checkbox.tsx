"use client";
import { Checkbox as RadixCheckbox, Label } from "radix-ui";
import { type ComponentPropsWithoutRef, type JSX, type ReactNode, useId } from "react";
import { FieldError, hasFieldError } from "../field/field-shell";
import { cx } from "../internal/cx";

export interface CheckboxProps extends Omit<ComponentPropsWithoutRef<typeof RadixCheckbox.Root>, "children"> {
  /** Visible label beside the box; the whole row is the hit area. */
  label: ReactNode;
  /** Helper line under the row, linked by aria-describedby. */
  helper?: ReactNode;
  /** Error message: sets aria-invalid, the 3px border and the error block under the row. */
  error?: ReactNode;
}

/**
 * Checkbox (DESIGN.md 3.5, plan 3.5): a 24px box in a 44px row (48 on coarse pointers) with a
 * clickable label. For choices applied on submit; a setting that acts at once is a Switch.
 * `checked="indeterminate"` draws a bar. Radix Checkbox, so it is a client component.
 */
export function Checkbox({
  label,
  helper,
  error,
  className,
  id: idProp,
  "aria-describedby": describedBy,
  ...rest
}: CheckboxProps): JSX.Element {
  const base = useId();
  const id = idProp ?? `${base}-control`;
  const invalid = hasFieldError(error);
  const helperId = `${base}-helper`;
  const errorId = `${base}-error`;
  return (
    <div className={cx("rt-control", className)} data-invalid={invalid ? "" : undefined}>
      <div className="rt-control__row">
        <RadixCheckbox.Root
          {...rest}
          id={id}
          className="rt-control__box"
          aria-invalid={invalid || undefined}
          aria-describedby={cx(describedBy, helper ? helperId : undefined, invalid ? errorId : undefined)}
        >
          <RadixCheckbox.Indicator className="rt-control__mark">
            <svg className="rt-control__tick" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
              <path d="M2 7.5 5.5 11 12 3" fill="none" stroke="currentColor" strokeWidth="2.5" />
            </svg>
            <svg className="rt-control__bar" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
              <path d="M3 7h8" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </RadixCheckbox.Indicator>
        </RadixCheckbox.Root>
        <Label.Root className="rt-control__label" htmlFor={id}>
          {label}
        </Label.Root>
      </div>
      {helper ? (
        <p id={helperId} className="rt-control__helper">
          {helper}
        </p>
      ) : null}
      {invalid ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}
