"use client";
import { Label, Switch as RadixSwitch } from "radix-ui";
import { type ComponentPropsWithoutRef, type JSX, type ReactNode, useId, useRef, useState } from "react";
import { cx } from "../internal/cx";

export type SwitchLook = "square" | "word" | "glyph";

export interface SwitchProps
  extends Omit<ComponentPropsWithoutRef<typeof RadixSwitch.Root>, "children" | "onCheckedChange"> {
  /** Visible label on the left of the row; the whole row is the hit area. */
  label: ReactNode;
  /** Helper line under the label, linked by aria-describedby. */
  helper?: ReactNode;
  /**
   * Called with the next state. Return a promise to make the switch wait: it shows the dither,
   * sets aria-busy and flips only when the promise resolves. A rejection leaves it unchanged.
   */
  onCheckedChange?: (next: boolean) => void | Promise<void>;
  /** Called when onCheckedChange rejects; show an error toast from here. */
  onError?: (err: unknown) => void;
  /** The state words beside the track (inside it for look "word"). Default "On" and "Off". */
  onText?: string;
  offText?: string;
  /**
   * Board B23. "square" (default, C): a square track with the word beside it (Bands: the gold
   * sticker knob). "word" (A): the word inside a pill track. "glyph" (B): a dash or a check in the knob.
   */
  look?: SwitchLook;
}

/**
 * Switch (DESIGN.md 3.5 and 13.4, plan 3.5, board B23): for a setting that applies at once,
 * never waiting for a Save button. Radix Switch, so `role="switch"` and `aria-checked` carry the
 * state; the visible word is aria-hidden to avoid double speech. Client component.
 */
export function Switch({
  label,
  helper,
  onCheckedChange,
  onError,
  onText = "On",
  offText = "Off",
  look = "square",
  checked: checkedProp,
  defaultChecked = false,
  className,
  id: idProp,
  disabled,
  "aria-describedby": describedBy,
  ...rest
}: SwitchProps): JSX.Element {
  const base = useId();
  const id = idProp ?? `${base}-control`;
  const helperId = `${base}-helper`;
  const [own, setOwn] = useState(defaultChecked);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const checked = checkedProp ?? own;

  const change = (next: boolean) => {
    if (pending.current) return;
    let result: void | Promise<void>;
    try {
      result = onCheckedChange?.(next);
    } catch (err) {
      onError?.(err);
      return;
    }
    if (typeof (result as Promise<void> | undefined)?.then !== "function") {
      setOwn(next);
      return;
    }
    pending.current = true;
    setBusy(true);
    (result as Promise<void>).then(
      () => {
        pending.current = false;
        setBusy(false);
        setOwn(next);
      },
      (err: unknown) => {
        pending.current = false;
        setBusy(false);
        onError?.(err);
      },
    );
  };

  const word = checked ? onText : offText;
  return (
    <div className={cx("rt-switch", className)} data-look={look}>
      <div className="rt-switch__row">
        <span className="rt-switch__text">
          <Label.Root className="rt-switch__label" htmlFor={id}>
            {label}
          </Label.Root>
          {helper ? (
            <span id={helperId} className="rt-switch__helper">
              {helper}
            </span>
          ) : null}
        </span>
        <span className="rt-switch__control">
          <RadixSwitch.Root
            {...rest}
            id={id}
            checked={checked}
            onCheckedChange={change}
            disabled={disabled}
            className="rt-switch__track"
            aria-busy={busy || undefined}
            aria-describedby={cx(describedBy, helper ? helperId : undefined)}
          >
            {look === "word" ? (
              <span className="rt-switch__inner-word" aria-hidden="true">
                {word}
              </span>
            ) : null}
            <RadixSwitch.Thumb className="rt-switch__thumb">
              {look === "glyph" ? (
                <svg className="rt-switch__glyph" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                  {checked ? (
                    <path d="M2 7.5 5.5 11 12 3" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  ) : (
                    <path d="M4 7h6" stroke="currentColor" strokeWidth="2.5" />
                  )}
                </svg>
              ) : null}
              {busy ? <span className="rt-switch__busy" aria-hidden="true" /> : null}
            </RadixSwitch.Thumb>
          </RadixSwitch.Root>
          {look === "square" ? (
            <span className="rt-switch__word" data-state={checked ? "checked" : "unchecked"} aria-hidden="true">
              {word}
            </span>
          ) : null}
        </span>
      </div>
    </div>
  );
}
