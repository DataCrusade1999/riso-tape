"use client";
import { RadioGroup } from "radix-ui";
import { type ComponentPropsWithoutRef, type JSX, useId, useState } from "react";
import { cx } from "../internal/cx";
import { SegmentTick } from "../internal/segment-tick";

export interface SegmentedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps extends Omit<ComponentPropsWithoutRef<typeof RadioGroup.Root>, "children" | "orientation"> {
  /** Names the group, and shows beside it unless `labelHidden`. */
  label: string;
  labelHidden?: boolean;
  /** Two to five short options. */
  options: readonly SegmentedOption[];
}

/**
 * SegmentedControl (DESIGN.md 14.8): two to five options in one row, for changing how the same
 * content is shown. The chosen segment has the primary fill and a tick. A radio group (Radix), so
 * arrow keys choose and the row is one tab stop. For views with their own page, use SegmentedNav.
 * Client component.
 */
export function SegmentedControl({ label, labelHidden = false, options, value, defaultValue, onValueChange, className, ...rest }: SegmentedControlProps): JSX.Element {
  const labelId = useId();
  const [own, setOwn] = useState(defaultValue ?? "");
  const chosen = value !== undefined ? value : own; // null is a choice too: none
  return (
    <div className={cx("rt-segmented", className)}>
      {labelHidden ? null : (
        <span className="rt-segmented__label" id={labelId}>
          {label}
        </span>
      )}
      <RadioGroup.Root
        {...rest}
        orientation="horizontal"
        className="rt-segmented__row"
        value={chosen}
        onValueChange={(next) => {
          setOwn(next);
          onValueChange?.(next);
        }}
        {...(labelHidden ? { "aria-label": label } : { "aria-labelledby": labelId })}
      >
        {options.map((o) => (
          <RadioGroup.Item key={o.value} value={o.value} disabled={o.disabled} className="rt-segmented__segment">
            {chosen === o.value ? <SegmentTick /> : null}
            {o.label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}
