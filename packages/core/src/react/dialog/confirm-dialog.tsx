"use client";
import { AlertDialog } from "radix-ui";
import { type JSX, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Button } from "../button/button";
import { TextField } from "../field/text-field";
import { useMedia } from "../internal/use-media";
import { useReturnFocus } from "../internal/use-return-focus";

export interface ConfirmDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The element that opens it (rendered with AlertDialog.Trigger asChild). */
  trigger?: ReactNode;
  /** The action and its object: "Delete 3 loops?" */
  title: string;
  /** The consequence, and whether it can be undone. */
  consequence: ReactNode;
  /** The verb, never OK or Yes: "Delete 3 loops". */
  confirmLabel: string;
  /** Default "Cancel". */
  cancelLabel?: string;
  /** Shown on the confirm button while onConfirm runs. Default "Working". */
  pendingLabel?: string;
  /** Runs on confirm. While its promise is pending the dialog stays open; if it rejects, the dialog shows errorLabel and stays open. */
  onConfirm: () => void | Promise<void>;
  /** The danger button (red, a triangle) instead of primary. */
  danger?: boolean;
  /** Ask the user to type `value` first (exact, case-sensitive, trimmed); `lost` lists what goes. */
  typedConfirm?: { value: string; lost?: ReactNode };
  /** Typed-confirm field label. Default "Type {value} to confirm". */
  typedLabel?: ReactNode;
  /** Shown once the typed value matches. Default "Matches". */
  matchesLabel?: string;
  /** Shown when onConfirm rejects. Default "That didn't work. Try again." */
  errorLabel?: ReactNode;
}

const PHONE = "(max-width: 600px)";

/**
 * ConfirmDialog (plan 3.12): Radix AlertDialog with Cancel and the verb. Initial focus is on
 * Cancel, or on the typed-confirm field, and returns to what had it before. The confirm button is ours, not AlertDialog.Action, so
 * an async confirm stays open while pending and on failure. On phones the buttons stack with the
 * action first in both the DOM and the visual order. Client component.
 */
export function ConfirmDialog({
  open: openProp,
  onOpenChange,
  trigger,
  title,
  consequence,
  confirmLabel,
  cancelLabel = "Cancel",
  pendingLabel = "Working",
  onConfirm,
  danger = false,
  typedConfirm,
  typedLabel,
  matchesLabel = "Matches",
  errorLabel = "That didn't work. Try again.",
}: ConfirmDialogProps): JSX.Element {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useReturnFocus((event) => {
    if (!typedConfirm) return;
    event.preventDefault();
    inputRef.current?.focus();
  });
  const phone = useMedia(PHONE);
  const errorId = useId();

  const setOpen = (next: boolean) => {
    if (!next && pending) return;
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  // However it closes (Cancel, Esc, or a parent setting open to false), it reopens clean: the
  // typed confirmation must be typed again.
  useEffect(() => {
    if (!open) {
      setTyped("");
      setFailed(false);
    }
  }, [open]);

  const matches = typedConfirm ? typed.trim() === typedConfirm.value : true;

  const confirm = async () => {
    if (!matches || pending) return;
    setFailed(false);
    setPending(true);
    try {
      await onConfirm();
      setPending(false);
      setOpen(false);
    } catch {
      setPending(false);
      setFailed(true);
    }
  };

  const cancel = (
    <AlertDialog.Cancel asChild key="cancel">
      <Button variant="secondary" disabled={pending}>
        {cancelLabel}
      </Button>
    </AlertDialog.Cancel>
  );
  const action = (
    <Button
      key="action"
      variant={danger ? "danger" : "primary"}
      aria-disabled={!matches || undefined}
      loading={pending}
      loadingLabel={pendingLabel}
      aria-describedby={failed ? errorId : undefined}
      onClick={() => void confirm()}
    >
      {confirmLabel}
    </Button>
  );

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      {trigger ? <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger> : null}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="rt-dialog__scrim" />
        <AlertDialog.Content
          className="rt-dialog"
          data-size="default"
          {...returnFocus}
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          <span className="rt-dialog__handle" aria-hidden="true" />
          <AlertDialog.Title className="rt-dialog__title">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="rt-dialog__description">{consequence}</div>
          </AlertDialog.Description>
          {typedConfirm ? (
            <div className="rt-dialog__body">
              {typedConfirm.lost ? <div className="rt-dialog__lost">{typedConfirm.lost}</div> : null}
              <TextField
                ref={inputRef}
                label={
                  typedLabel ?? (
                    <>
                      Type <code className="rt-dialog__code">{typedConfirm.value}</code> to confirm
                    </>
                  )
                }
                value={typed}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void confirm();
                  }
                }}
              />
              <p role="status" className="rt-dialog__matches">
                {matches ? (
                  <>
                    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                      <path d="M2 8.5 6 12.5 14 3.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
                    </svg>
                    {matchesLabel}
                  </>
                ) : null}
              </p>
            </div>
          ) : null}
          {failed ? (
            <p id={errorId} className="rt-dialog__error" role="alert">
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M8 1 15 14H1z" fill="currentColor" />
              </svg>
              {errorLabel}
            </p>
          ) : null}
          {/* DOM order matches the visual order: Cancel then the action, action first on phones. */}
          <div className="rt-dialog__footer">{phone ? [action, cancel] : [cancel, action]}</div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
