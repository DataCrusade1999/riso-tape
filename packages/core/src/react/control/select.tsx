"use client";
import { Select as RadixSelect } from "radix-ui";
import { type JSX, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { type FieldCommon, FieldShell, hasFieldError } from "../field/field-shell";
import { cx } from "../internal/cx";
import { useAnchorTheme } from "../internal/use-anchor-theme";
import { useMedia } from "../internal/use-media";

export interface SelectOption {
  /**
   * Not "": the empty string means nothing is picked (the placeholder, and what a form reset with
   * no defaultValue reports), so an option with it is left out, with a warning outside production.
   */
  value: string;
  /** Plain text: the phone's own picker shows it too. */
  label: string;
  disabled?: boolean;
  /** Options with the same group sit under one heading, in the order the groups first appear. */
  group?: string;
}

export interface SelectProps extends FieldCommon {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  /** Also called when the containing form resets: with defaultValue, or "" when there is none. */
  onValueChange?: (value: string) => void;
  /** Form field name: both variants submit it. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Shown, dim, until a value is picked. */
  placeholder?: string;
  /**
   * "auto" (default): the phone's own picker on a coarse pointer or at 600px and under, the
   * Radix list elsewhere. true or false forces one.
   */
  native?: "auto" | boolean;
  /** Board B23. "row" (B, default): the active row fills navy (Bands: ultraviolet). "tint" (A): a tint and a 6px bar. */
  activeLook?: "row" | "tint";
  /** The word beside a disabled option in the list. Default "Not available". */
  disabledText?: string;
  className?: string;
  id?: string;
}

const PHONE = "(pointer: coarse), (max-width: 600px)";
const EMPTY = "\u0000rt-select-empty";

const nodeEnv = (): string | undefined =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;

const Chevron = () => (
  <svg className="rt-select__chevron" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
    <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

/** Options split into the ungrouped ones and the named groups, keeping first-seen order. */
function grouped(options: SelectOption[]) {
  const loose: SelectOption[] = [];
  const groups = new Map<string, SelectOption[]>();
  for (const o of options) {
    if (o.group === undefined) loose.push(o);
    else groups.set(o.group, [...(groups.get(o.group) ?? []), o]);
  }
  return { loose, groups: [...groups] };
}

/**
 * Select (DESIGN.md 3.5, plan 3.6, board B23): a trigger like the text field with a chevron. On
 * desktop a Radix list opens under it (arrow keys move, typing jumps, Enter picks, Escape
 * closes); on phones the phone's own picker opens, and only the trigger is styled. The server
 * and the first client render use the Radix trigger, so hydration matches. Client component.
 */
export function Select({
  label,
  helper,
  error,
  loading = false,
  requiredLabel,
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  required,
  disabled,
  placeholder,
  native = "auto",
  activeLook = "row",
  disabledText = "Not available",
  className,
  id,
}: SelectProps): JSX.Element {
  const phone = useMedia(PHONE);
  const useNative = native === "auto" ? phone : native;
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const invalid = hasFieldError(error);
  const pick = (next: string) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const usable = options.filter((o) => o.value !== "");
  const dropped = options.length - usable.length;
  const { loose, groups } = grouped(usable);
  useEffect(() => {
    if (dropped && nodeEnv() !== "production") {
      console.warn(`riso-tape Select: ${dropped} option(s) with value "" left out; "" means nothing is picked, so give each option a non-empty value.`);
    }
  }, [dropped]);

  // A form reset goes back to defaultValue. Both variants hold the value in React, which would
  // otherwise put the picked value back after the browser resets the form's controls.
  const control = useRef<HTMLSelectElement | HTMLButtonElement>(null);
  const popup = useAnchorTheme(control);
  const latest = useRef({ value, defaultValue, onValueChange });
  latest.current = { value, defaultValue, onValueChange };
  useEffect(() => {
    const form = control.current?.form;
    if (!form) return;
    const onReset = () => {
      const { value: was, defaultValue: initial, onValueChange: report } = latest.current;
      setOwn(initial);
      if (was !== initial) report?.(initial ?? "");
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [useNative]);

  const item = (o: SelectOption): ReactNode => (
    <RadixSelect.Item
      key={o.value}
      value={o.value}
      disabled={o.disabled}
      className="rt-select__item"
      // A disabled row's name carries its visible note too (WCAG 2.5.3, label in name).
      {...(o.disabled ? { "aria-labelledby": undefined, "aria-label": `${o.label} ${disabledText}` } : {})}
    >
      <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
      {o.disabled ? <> <span className="rt-select__note">{disabledText}</span></> : null}
      <RadixSelect.ItemIndicator className="rt-select__check">
        <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
          <path d="M2 7.5 5.5 11 12 3" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      </RadixSelect.ItemIndicator>
    </RadixSelect.Item>
  );

  return (
    <FieldShell
      kind="select"
      label={label}
      helper={helper}
      error={error}
      loading={loading}
      required={required}
      requiredLabel={requiredLabel}
      className={cx("rt-select", className)}
      id={id}
    >
      {(ids) =>
        useNative ? (
          <>
            <select
              ref={control as Ref<HTMLSelectElement>}
              id={ids.id}
              className="rt-select__trigger rt-select__native"
              name={name}
              required={required}
              disabled={disabled}
              value={value ?? ""}
              onChange={(e) => pick(e.currentTarget.value)}
              aria-invalid={invalid || undefined}
              aria-busy={loading || undefined}
              aria-describedby={ids.describedBy}
            >
              {placeholder !== undefined || !value ? (
                <option value="" disabled>
                  {placeholder ?? ""}
                </option>
              ) : null}
              {loose.map((o) => (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                  {o.label}
                </option>
              ))}
              {groups.map(([g, list]) => (
                <optgroup key={g} label={g}>
                  {list.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.disabled}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <Chevron />
          </>
        ) : (
          <RadixSelect.Root
            value={value ?? ""}
            onValueChange={pick}
            name={name}
            required={required}
            disabled={disabled}
          >
            <RadixSelect.Trigger
              ref={control as Ref<HTMLButtonElement>}
              id={ids.id}
              className="rt-select__trigger"
              aria-invalid={invalid || undefined}
              aria-busy={loading || undefined}
              aria-describedby={ids.describedBy}
            >
              <RadixSelect.Value placeholder={placeholder} />
              <RadixSelect.Icon asChild>
                <Chevron />
              </RadixSelect.Icon>
            </RadixSelect.Trigger>
            <RadixSelect.Portal>
              <RadixSelect.Content
                ref={popup}
                position="popper"
                sideOffset={8}
                collisionPadding={16}
                className="rt-select__content"
                data-active={activeLook}
                style={{ minInlineSize: "var(--radix-select-trigger-width)", maxBlockSize: "var(--radix-select-content-available-height)" }}
              >
                <RadixSelect.Viewport className="rt-select__viewport">
                  {usable.length === 0 ? (
                    <RadixSelect.Item value={EMPTY} disabled className="rt-select__item">
                      <RadixSelect.ItemText>No options</RadixSelect.ItemText>
                    </RadixSelect.Item>
                  ) : null}
                  {loose.map(item)}
                  {groups.map(([g, list]) => (
                    <RadixSelect.Group key={g}>
                      <RadixSelect.Label className="rt-select__group">{g}</RadixSelect.Label>
                      {list.map(item)}
                    </RadixSelect.Group>
                  ))}
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
        )
      }
    </FieldShell>
  );
}
