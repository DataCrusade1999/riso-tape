"use client";
import { Command } from "cmdk";
import { Dialog as RadixDialog } from "radix-ui";
import { type ComponentProps, type JSX, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "../button/button";
import { cx } from "../internal/cx";
import { useMedia } from "../internal/use-media";

export interface CommandItem {
  id: string;
  label: string;
  /** The heading it sits under. "Tools", "Pages" and "Actions" come first, in that order; any others follow in the order of `items`. */
  group: string;
  /** A few quiet words at the end of the row, such as the page a section is on. */
  note?: string;
  keywords?: string[];
  /** A 24px glyph; decorative. */
  icon?: ReactNode;
  onSelect: () => void;
}

export interface CommandBarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Filter gated tools out before passing them: gated items are never shown disabled. */
  items: CommandItem[];
  /** On phones with an empty query: up to 4 large suggestions, plus the latest tool. */
  suggestions?: CommandItem[];
  /** error shows "Search failed. Press Enter to retry." and Enter calls onRetry. */
  state?: "ready" | "error";
  onRetry?: () => void;
  /** Labels. */
  label?: string;
  placeholder?: string;
  emptyTitle?: string;
  emptyBody?: string;
  errorLabel?: string;
  suggestionsLabel?: string;
  escLabel?: string;
  className?: string;
}

const GROUPS = ["Tools", "Pages", "Actions"];
const PHONE = "(max-width: 600px)";

const ownEntryOnTop = () => Boolean((window.history.state as { rtCommand?: boolean } | null)?.rtCommand);

/**
 * While open on a phone, the back button closes it: one history entry is pushed on open, a
 * popstate closes, and closing any other way takes the entry back off. The returned `leave(then)`
 * takes the entry off and, once it is gone, runs `then` and closes, so a `then` that navigates
 * with pushState leaves no entry behind. Exported for tests.
 */
export function useBackToClose(active: boolean, close: () => void): (then: () => void) => void {
  const closeRef = useRef(close);
  closeRef.current = close;
  const after = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!active) return;
    window.history.pushState({ rtCommand: true }, "");
    let popped = false;
    const onPop = () => {
      popped = true;
      const then = after.current;
      after.current = null;
      then?.();
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      const pending = after.current;
      after.current = null;
      if (pending) {
        // Closed while a pick waits for its popstate: the Back is already on its way, so run the
        // pick when it lands instead of sending a second one.
        window.addEventListener(
          "popstate",
          () => {
            pending();
            closeRef.current();
          },
          { once: true },
        );
      } else if (!popped && ownEntryOnTop()) window.history.back();
    };
  }, [active]);
  return (then) => {
    if (after.current) return;
    if (active && ownEntryOnTop()) {
      after.current = then;
      window.history.back();
      return;
    }
    then();
    closeRef.current();
  };
}

/**
 * Tracks the visual viewport while open on a phone: its height (--_vvh) and how far its bottom sits
 * above the layout viewport's (--_vvb), so the sheet and its input stay above the keyboard.
 */
function useVisualViewport(active: boolean): { height: number; bottom: number } | undefined {
  const [vp, setVp] = useState<{ height: number; bottom: number }>();
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const update = () => setVp({ height: vv.height, bottom: Math.max(0, window.innerHeight - vv.offsetTop - vv.height) });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [active]);
  return vp;
}

/** A downward swipe of more than 64px on the handle closes the sheet. */
const SWIPE_CLOSE = 64;

/**
 * CommandBar (plan 3.13): a palette on desktop (640px, 15vh from the top) and a bottom sheet on
 * phones, with the input pinned at the bottom above the keyboard and the best match nearest the
 * thumb. Radix Dialog plus cmdk: a dialog holding a combobox and a listbox. Esc, the back button
 * (phones) and the scrim close it. Client component.
 */
export function CommandBar({
  open,
  onOpenChange,
  items,
  suggestions,
  state = "ready",
  onRetry,
  label = "Search",
  placeholder = "Search tools and pages",
  emptyTitle = "No matching command",
  emptyBody = "Try a tool name or a page.",
  errorLabel = "Search failed. Press Enter to retry.",
  suggestionsLabel = "Suggested",
  escLabel = "Esc",
  className,
}: CommandBarProps): JSX.Element {
  const phone = useMedia(PHONE);
  const [query, setQuery] = useState("");
  const vp = useVisualViewport(open && phone);
  const swipeFrom = useRef<number | null>(null);
  // The palette is opened by a hotkey or any button, not a Radix trigger, so Radix has nothing to
  // return focus to: remember what had focus when it opened and restore it on every close.
  const opener = useRef<HTMLElement | null>(null);
  const close = () => onOpenChange(false);
  const leave = useBackToClose(open && phone, close);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  // On a phone the history entry comes off before onSelect runs, in case it navigates.
  const select = (item: CommandItem) => leave(item.onSelect);

  // On phones the list renders bottom-up (best match nearest the thumb), so the arrow keys swap:
  // ArrowUp moves to the next match, which sits above.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (state === "error" && e.key === "Enter") {
      e.preventDefault();
      onRetry?.();
      return;
    }
    if (phone && (e.key === "ArrowUp" || e.key === "ArrowDown") && !(e.nativeEvent as { rtSwapped?: boolean }).rtSwapped) {
      e.preventDefault();
      e.stopPropagation();
      const swapped = new globalThis.KeyboardEvent("keydown", { key: e.key === "ArrowUp" ? "ArrowDown" : "ArrowUp", bubbles: true });
      (swapped as unknown as { rtSwapped: boolean }).rtSwapped = true;
      e.target.dispatchEvent(swapped);
    }
  };

  const showSuggestions = phone && query === "" && suggestions && suggestions.length > 0;
  const row = (item: CommandItem) => (
    <Command.Item key={item.id} value={item.id} keywords={[item.label, ...(item.keywords ?? [])]} onSelect={() => select(item)} className="rt-command__item">
      {item.icon ? (
        <span className="rt-command__icon" aria-hidden="true">
          {item.icon}
        </span>
      ) : null}
      <span>{item.label}</span>
      {item.note ? <span className="rt-command__note">{item.note}</span> : null}
    </Command.Item>
  );

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="rt-dialog__scrim" />
        <RadixDialog.Content
          className={cx("rt-command", className)}
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            const el = document.activeElement;
            opener.current = el instanceof HTMLElement && el !== document.body ? el : null;
          }}
          onCloseAutoFocus={(e) => {
            if (!opener.current) return;
            e.preventDefault();
            // The choice may have scrolled the page already.
            opener.current.focus({ preventScroll: true });
          }}
          style={vp ? ({ "--_vvh": `${vp.height}px`, "--_vvb": `${vp.bottom}px` } as ComponentProps<"div">["style"]) : undefined}
        >
          <RadixDialog.Title className="rt-visually-hidden">{label}</RadixDialog.Title>
          <Command label={label} className="rt-command__root" onKeyDown={onKeyDown} shouldFilter={!showSuggestions}>
            <span
              className="rt-command__handle"
              aria-hidden="true"
              onPointerDown={(e) => {
                swipeFrom.current = e.clientY;
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerUp={(e) => {
                if (swipeFrom.current !== null && e.clientY - swipeFrom.current > SWIPE_CLOSE) close();
                swipeFrom.current = null;
              }}
              onPointerCancel={() => {
                swipeFrom.current = null;
              }}
            />
            <div className="rt-command__input-row">
              <Command.Input value={query} onValueChange={setQuery} placeholder={placeholder} className="rt-command__input" />
              <kbd className="rt-command__esc" aria-hidden="true">
                {escLabel}
              </kbd>
            </div>
            <Command.List className="rt-command__list">
              {state === "error" ? (
                <p className="rt-command__error" role="alert">
                  <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                    <path d="M8 1 15 14H1z" fill="currentColor" />
                  </svg>
                  {errorLabel}
                </p>
              ) : showSuggestions ? (
                <Command.Group heading={suggestionsLabel} className="rt-command__group" data-suggestions="">
                  {suggestions.slice(0, 5).map(row)}
                </Command.Group>
              ) : (
                <>
                  <Command.Empty className="rt-command__empty">
                    <span className="rt-command__empty-title">{emptyTitle}</span>
                    <span>{emptyBody}</span>
                  </Command.Empty>
                  {[...new Set([...GROUPS, ...items.map((i) => i.group)])].map((g) => {
                    const list = items.filter((i) => i.group === g);
                    return list.length ? (
                      <Command.Group key={g} heading={g} className="rt-command__group">
                        {list.map(row)}
                      </Command.Group>
                    ) : null;
                  })}
                </>
              )}
            </Command.List>
          </Command>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

// No asChild: the key hint makes two children, and Slot takes exactly one.
export type CommandBarButtonProps = Extract<ButtonProps, { asChild?: false }> & {
  /** The key hint. Default "Ctrl K". */
  hint?: string;
};

/** A visible Search button with its key hint, for opening the CommandBar. Client component. */
export function CommandBarButton({ hint = "Ctrl K", ...rest }: CommandBarButtonProps): JSX.Element {
  return (
    <Button variant="secondary" {...rest}>
      <span className="rt-command__face">
        {rest.children ?? "Search"}
        <kbd className="rt-command__hint" aria-hidden="true">
          {hint}
        </kbd>
      </span>
    </Button>
  );
}
