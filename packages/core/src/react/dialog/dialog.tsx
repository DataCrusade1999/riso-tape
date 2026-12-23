"use client";
import { Dialog as RadixDialog } from "radix-ui";
import type { ComponentProps, JSX, ReactNode } from "react";
import { cx } from "../internal/cx";
import { useReturnFocus } from "../internal/use-return-focus";

/** The dialog root (Radix Dialog): controlled with open and onOpenChange, or uncontrolled. */
export const Dialog : typeof RadixDialog.Root = RadixDialog.Root;
/** Opens the dialog; use asChild with a Button. */
export const DialogTrigger : typeof RadixDialog.Trigger = RadixDialog.Trigger;
/** Closes the dialog; use asChild with a Button. */
export const DialogClose : typeof RadixDialog.Close = RadixDialog.Close;

export interface DialogContentProps extends Omit<ComponentProps<typeof RadixDialog.Content>, "title"> {
  /** "default" 480px, "form" 640px. */
  size?: "default" | "form";
  /** The visible title (26px 800); it names the dialog. */
  title: ReactNode;
  /** A line under the title; it describes the dialog. */
  description?: ReactNode;
  /** The buttons row: Cancel and the action. */
  footer?: ReactNode;
}

/**
 * Dialog content (DESIGN.md 3, plan 3.12): paper, a 2px navy border, an 8px blue offset
 * shadow, over a navy scrim with a dither layer. Focus is trapped and returns to the trigger, or to what had it before;
 * Esc and the scrim close it. At 600px and below it becomes a bottom sheet. Client component.
 */
export function DialogContent({ size = "default", title, description, footer, className, children, onOpenAutoFocus, onCloseAutoFocus, ...rest }: DialogContentProps): JSX.Element {
  const returnFocus = useReturnFocus(onOpenAutoFocus, onCloseAutoFocus);
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="rt-dialog__scrim" />
      <RadixDialog.Content
        {...rest}
        {...returnFocus}
        className={cx("rt-dialog", className)}
        data-size={size}
        // With a description, Radix links it; without one, an explicit undefined tells Radix none is meant.
        {...(description ? {} : { "aria-describedby": rest["aria-describedby"] })}
      >
        <span className="rt-dialog__handle" aria-hidden="true" />
        <RadixDialog.Title className="rt-dialog__title">{title}</RadixDialog.Title>
        {description ? <RadixDialog.Description className="rt-dialog__description">{description}</RadixDialog.Description> : null}
        {children ? <div className="rt-dialog__body">{children}</div> : null}
        {footer ? <div className="rt-dialog__footer">{footer}</div> : null}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
