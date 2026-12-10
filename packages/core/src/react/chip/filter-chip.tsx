"use client";
import { Slot, Toggle, ToggleGroup } from "radix-ui";
import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";

export interface FilterChipProps extends Omit<ComponentProps<typeof Toggle.Root>, "children"> {
  /** The label. A 12px check shows when on. */
  children: ReactNode;
}

const Check = (): JSX.Element => (
  <svg className="rt-chip__check" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
    <path d="M1.5 6.5 4.5 9.5 10.5 2.5" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

// Slottable marks the label as the asChild target, so the check stays a sibling inside it.
/** Filter chip (DESIGN.md 3.6, plan 3.7): a Radix Toggle, outlined when off, navy with a check when on. Client. */
export function FilterChip({ className, children, ...rest }: FilterChipProps): JSX.Element {
  return (
    <Toggle.Root {...rest} className={cx("rt-chip rt-chip--filter", className)}>
      <Check />
      <Slot.Slottable>{children}</Slot.Slottable>
    </Toggle.Root>
  );
}

export type FilterChipGroupProps = ComponentProps<typeof ToggleGroup.Root>;

/** A row of filter chips (Radix ToggleGroup: role="toolbar" with type="multiple", arrow keys move between chips). Give it an aria-label. Children are FilterChipGroupItem. */
export function FilterChipGroup({ className, ...rest }: FilterChipGroupProps): JSX.Element {
  return <ToggleGroup.Root {...rest} className={cx("rt-chip-group", className)} />;
}

export interface FilterChipGroupItemProps extends Omit<ComponentProps<typeof ToggleGroup.Item>, "children"> {
  children: ReactNode;
}

/** One chip in a FilterChipGroup. */
export function FilterChipGroupItem({ className, children, ...rest }: FilterChipGroupItemProps): JSX.Element {
  return (
    <ToggleGroup.Item {...rest} className={cx("rt-chip rt-chip--filter", className)}>
      <Check />
      <Slot.Slottable>{children}</Slot.Slottable>
    </ToggleGroup.Item>
  );
}
