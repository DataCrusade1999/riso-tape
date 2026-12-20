"use client";
import { type ComponentProps, type JSX, type RefObject, useEffect, useRef, useState } from "react";
import { cx } from "../internal/cx";

export interface CopyButtonProps extends Omit<ComponentProps<"button">, "children" | "onClick" | "type"> {
  /** The text put on the clipboard. */
  text: string;
  /** The word at rest. Default "Copy". */
  label?: string;
  /** The word after a copy, with a tick, for `resetAfter` ms. Default "Copied". */
  copiedLabel?: string;
  /** The word when the clipboard is not available (an insecure page, an old browser, a refusal). Default "Select". */
  selectLabel?: string;
  /** The element whose text "Select" selects, so the reader can press Ctrl+C. Without it, Select has nothing to select. */
  selectRef?: RefObject<Element | null>;
  /** How long "Copied" stays, in ms. Default 2000. */
  resetAfter?: number;
  /** Called with the text after it reached the clipboard. */
  onCopied?: (text: string) => void;
}

type State = "idle" | "copied" | "select";

const canCopy = (): boolean => typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function";

function selectContents(el: Element | null | undefined): boolean {
  const selection = window.getSelection();
  if (!el || !selection || !el.textContent) return false;
  const range = document.createRange();
  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

/**
 * CopyButton (issue #306, boards W3): puts `text` on the clipboard. Copied is the OK fill with a
 * tick and the word (a word and a shape, not colour alone), announced politely, and goes back
 * after `resetAfter`. Where the clipboard API is missing or refuses, the button becomes
 * "Select": a dashed border, a dashed square and the word; pressing it selects `selectRef`'s text
 * for Ctrl+C. All three words share one grid cell, so the width never changes. Client component.
 */
export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  selectLabel = "Select",
  selectRef,
  resetAfter = 2000,
  onCopied,
  className,
  ...rest
}: CopyButtonProps): JSX.Element {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);
  const flip = useRef(false);

  // After hydration, so server and client markup match: no clipboard means Select from the start.
  useEffect(() => {
    mounted.current = true;
    if (!canCopy()) setState("select");
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const select = () => {
    // Say so only when something was selected; a trailing zero-width space on every other press makes a repeat a change, so it is spoken again.
    flip.current = !flip.current;
    const text = selectContents(selectRef?.current) ? "Selected. Press Ctrl+C or Cmd+C to copy." : "Select the text by hand, then copy it.";
    setMessage(flip.current ? text : `${text}\u200b`);
  };

  const handleClick = () => {
    if (state === "select") {
      select();
      return;
    }
    if (!canCopy()) {
      setState("select");
      select();
      return;
    }
    clearTimeout(timer.current);
    navigator.clipboard.writeText(text).then(
      () => {
        if (!mounted.current) return;
        clearTimeout(timer.current);
        setState("copied");
        setMessage(copiedLabel);
        onCopied?.(text);
        timer.current = setTimeout(() => {
          setState("idle");
          setMessage("");
        }, resetAfter);
      },
      () => {
        if (!mounted.current) return;
        setState("select");
        select();
      },
    );
  };

  const word = (value: string, active: boolean) => (
    <span className="rt-copy__word" data-active={active ? "true" : "false"} aria-hidden={active ? undefined : true}>
      {value}
    </span>
  );

  return (
    <span className="rt-copy" data-state={state}>
      <button {...rest} type="button" className={cx("rt-copy__button", className)} data-state={state} onClick={handleClick}>
        <svg className="rt-copy__icon" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
          {state === "copied" ? (
            <path d="M2 7.5l3.5 3.5L12 3.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          ) : state === "select" ? (
            <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.4 2" />
          ) : (
            <>
              <rect x="4.5" y="4.5" width="7.5" height="7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M2 9.5V2h7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </>
          )}
        </svg>
        <span className="rt-copy__words">
          {word(label, state === "idle")}
          {word(copiedLabel, state === "copied")}
          {word(selectLabel, state === "select")}
        </span>
      </button>
      {/* Outside the button, always present, so a change is spoken. */}
      <span role="status" className="rt-visually-hidden">
        {message}
      </span>
    </span>
  );
}
