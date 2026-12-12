"use client";
import { Label, RadioGroup as RadixRadioGroup } from "radix-ui";
import { type ComponentPropsWithoutRef, type JSX, type ReactNode, useId } from "react";
import { FieldError, hasFieldError } from "../field/field-shell";
import { cx } from "../internal/cx";

export interface RadioOption {
  value: string;
  label: ReactNode;
  /** A line under this option, linked to it by aria-describedby. */
  helper?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps extends Omit<ComponentPropsWithoutRef<typeof RadixRadioGroup.Root>, "children"> {
  /** The group's name, shown above the options and naming the radiogroup. */
  legend: ReactNode;
  /** Helper line under the group. */
  helper?: ReactNode;
  /** Error message: sets aria-invalid, the 3px borders and the error block under the group. */
  error?: ReactNode;
  options: RadioOption[];
  /** Word added to the legend of a required group. Default "required". */
  requiredLabel?: string;
}

/**
 * RadioGroup (DESIGN.md 3.5, plan 3.5): 24px circles with a 12px dot, one 44px row per option
 * (48 on coarse pointers), each label clickable. Arrow keys move between options (Radix
 * RadioGroup), so it is a client component.
 */
export function RadioGroup({
  legend,
  helper,
  error,
  options,
  requiredLabel = "required",
  required,
  className,
  "aria-describedby": describedBy,
  ...rest
}: RadioGroupProps): JSX.Element {
  const base = useId();
  const invalid = hasFieldError(error);
  const legendId = `${base}-legend`;
  const helperId = `${base}-helper`;
  const errorId = `${base}-error`;
  return (
    <div className={cx("rt-control", "rt-control--group", className)} data-invalid={invalid ? "" : undefined}>
      <span id={legendId} className="rt-control__legend">
        {legend}
        {required ? <span className="rt-control__required"> ({requiredLabel})</span> : null}
      </span>
      <RadixRadioGroup.Root
        {...rest}
        required={required}
        className="rt-control__options"
        aria-labelledby={legendId}
        aria-invalid={invalid || undefined}
        aria-describedby={cx(describedBy, helper ? helperId : undefined, invalid ? errorId : undefined)}
      >
        {options.map((o, i) => {
          const id = `${base}-option-${i}`;
          const optionHelperId = `${id}-helper`;
          return (
            <div key={o.value} className="rt-control__option">
              <div className="rt-control__row">
                <RadixRadioGroup.Item
                  id={id}
                  value={o.value}
                  disabled={o.disabled}
                  className="rt-control__box"
                  data-shape="radio"
                  aria-describedby={o.helper ? optionHelperId : undefined}
                >
                  <RadixRadioGroup.Indicator className="rt-control__dot" />
                </RadixRadioGroup.Item>
                <Label.Root className="rt-control__label" htmlFor={id}>
                  {o.label}
                </Label.Root>
              </div>
              {o.helper ? (
                <p id={optionHelperId} className="rt-control__helper">
                  {o.helper}
                </p>
              ) : null}
            </div>
          );
        })}
      </RadixRadioGroup.Root>
      {helper ? (
        <p id={helperId} className="rt-control__helper">
          {helper}
        </p>
      ) : null}
      {invalid ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}
