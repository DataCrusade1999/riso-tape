"use client";
import { Toast as RadixToast } from "radix-ui";
import { createContext, type JSX, type ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "../button/button";
import { BandStrip } from "../internal/band-strip";
import { useMedia } from "../internal/use-media";

/** Done toasts leave after this (tokens: component.toast.duration-done). */
const DONE_MS = 5000;
/** Undo toasts stay longer (tokens: component.toast.duration-undo). */
const UNDO_MS = 8000;
/** The "Undone" confirmation. */
const UNDONE_MS = 3000;
/**
 * Working and Error toasts stay. Radix skips its timer for Infinity without clearing the one
 * already running, so a Done toast turned back into Working would still close; the longest
 * setTimeout delay (about 24 days) replaces that timer instead.
 */
const STAYS = 2 ** 31 - 1;
/** Announced words leave the page after this, as Radix's do. */
const SAID_MS = 1000;
/** At most this many toasts at once (tokens: component.toast.max-stack). */
const MAX = 3;

export type ToastKind = "working" | "done" | "error";

export interface ToastUndo {
  /** Default "Undo". */
  label?: string;
  /** The inverse action. When it settles, an "Undone." toast shows for 3s. */
  run: () => void | Promise<void>;
  /** Called with the error when `run` throws or rejects; an error toast with Retry shows either way. */
  onError?: (error: unknown) => void;
}

export interface ToastOptions {
  kind: ToastKind;
  /** One plain sentence: "Loop saved.", "Couldn't save the loop." */
  title: string;
  /** The reason or detail, on its own line. */
  description?: string;
  /**
   * Error toasts: a Retry button calls this with the toast's id and leaves the toast open, so the
   * handler can turn the same toast into Working (`working({ title, id })`), then Done or Error.
   */
  retry?: (id: string) => void;
  /** Done toasts: an Undo button (8s instead of 5s). */
  undo?: ToastUndo;
  /** Reuse an id to update a toast in place (Working to Done). Default: a new id. */
  id?: string;
}

interface Entry {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
  retry?: (id: string) => void;
  undo?: ToastUndo;
  /** New for every change, so the live region speaks once per change. */
  version: number;
  open: boolean;
  /** How long it stays; Radix restarts its timer when this changes. */
  ms: number;
}

export interface ToastApi {
  /** A Working toast; it stays until done(), show() or dismiss() with its id. Returns the id. */
  working(opts: { title: string; id?: string }): string;
  /** Turns a toast (usually Working) into Done in place. */
  done(id: string, opts: { title: string; undo?: ToastUndo }): void;
  /** Shows a toast, or updates the open toast with `id` in place. Returns the id. */
  show(opts: ToastOptions): string;
  /** Closes a toast. */
  dismiss(id: string): void;
}

/** One store per provider: plain data outside React, so toasts can be raised from any handler. */
function createStore() {
  let entries: Entry[] = [];
  let seq = 0;
  let changes = 0;
  const listeners = new Set<() => void>();
  const set = (next: Entry[]) => {
    entries = next;
    for (const l of listeners) l();
  };

  const upsert = (opts: ToastOptions, ms?: number): string => {
    const id = opts.id ?? `rt-toast-${++seq}`;
    const current = entries.find((e) => e.id === id && e.open);
    const entry: Entry = {
      id,
      kind: opts.kind,
      title: opts.title,
      description: opts.description,
      retry: opts.retry,
      undo: opts.undo,
      open: true,
      version: ++changes,
      ms: ms ?? (opts.kind === "done" ? (opts.undo ? UNDO_MS : DONE_MS) : STAYS),
    };
    if (current) {
      set(entries.map((e) => (e === current ? entry : e)));
      return id;
    }
    // Newest first; closed toasts drop out here. Over the cap, the oldest toast that is neither
    // an error nor the one just added goes; errors are never evicted.
    let next = [entry, ...entries.filter((e) => e.open && e.id !== id)];
    while (next.length > MAX) {
      const victim = next.findLast((e) => e.kind !== "error" && e !== entry);
      if (!victim) break;
      next = next.filter((e) => e !== victim);
    }
    set(next);
    return id;
  };

  const api: ToastApi = {
    working: ({ title, id }) => upsert({ kind: "working", title, id }),
    done: (id, { title, undo }) => {
      upsert({ kind: "done", title, undo, id });
    },
    show: (opts) => upsert(opts),
    dismiss: (id) => set(entries.map((e) => (e.id === id ? { ...e, open: false } : e))),
  };

  return {
    api,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    get: () => entries,
    undone: (title: string) => upsert({ kind: "done", title }, UNDONE_MS),
  };
}

const Context = createContext<ToastApi | null>(null);

/** The toast API from the nearest ToastProvider. */
export function useToast(): ToastApi {
  const api = useContext(Context);
  if (!api) throw new Error("useToast needs a <ToastProvider> above it.");
  return api;
}

export interface ToastProviderProps {
  children: ReactNode;
  /**
   * The error toast's look (board B22). "head" (default): paper with a red head strip holding the
   * triangle and "Failed" (Bands: a panel with a coral head). "slab": the whole toast in the
   * failure colour. "badge": Overprint navy like Done with a red "Failed" chip; Bands paper with a
   * tilted coral "Failed" sticker.
   */
  errorLook?: "head" | "slab" | "badge";
  /** Names the toast region; {hotkey} becomes the key. Default "Notifications ({hotkey})". */
  label?: string;
  /** Default "Close". */
  closeLabel?: string;
  /** The word beside the triangle. Default "Failed". */
  failedLabel?: string;
  /** Default "Retry". */
  retryLabel?: string;
  /** Shown for 3s after an undo runs. Default "Undone." */
  undoneTitle?: string;
  /** The error toast after an undo fails. Default "Couldn't undo that." */
  undoFailedTitle?: string;
}

/**
 * Toasts (DESIGN.md 3.9, board B22): Working, Done, Undo and Error, raised with useToast().
 * Radix Toast underneath: F8 focuses the toasts, Esc closes the focused one, swipe dismisses
 * (right on desktop, down on phones) and timers pause on hover, focus and window blur. Desktop:
 * top right, newest on top, at most three; phones: bottom, full width. Client component.
 */
export function ToastProvider({
  children,
  errorLook = "head",
  label = "Notifications ({hotkey})",
  closeLabel = "Close",
  failedLabel = "Failed",
  retryLabel = "Retry",
  undoneTitle = "Undone.",
  undoFailedTitle = "Couldn't undo that.",
}: ToastProviderProps): JSX.Element {
  const store = useMemo(createStore, []);
  const entries = useSyncExternalStore(store.subscribe, store.get, store.get);
  const phone = useMedia("(max-width: 600px)");

  // Every toast is announced here, when it appears and when it changes in place: politely, or
  // assertively for an error. Radix would announce a new toast in a live region of its own that
  // arrives with it, which Firefox with NVDA does not speak (#249), so its region goes in a hidden
  // element. Each message is an element of its own, so one that follows at once doesn't take the
  // words of the one before away, and the same words twice are said twice.
  const [said, setSaid] = useState<{ key: number; urgent: boolean; text: string }[]>([]);
  const [silent, setSilent] = useState<HTMLElement | null>(null);
  const versions = useRef(new Map<string, number>());
  const lastKey = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const open = entries.filter((e) => e.open);
    const changed = open.filter((e) => versions.current.get(e.id) !== e.version);
    versions.current = new Map(open.map((e) => [e.id, e.version]));
    if (changed.length === 0) return;
    const now = changed.map((e) => ({ key: ++lastKey.current, urgent: e.kind === "error", text: [e.title, e.description].filter(Boolean).join(" ") }));
    setSaid((all) => [...all, ...now]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setSaid((all) => all.filter((message) => !now.includes(message)));
    }, SAID_MS);
    timers.current.add(timer);
  }, [entries]);
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearTimeout);
  }, []);
  const say = (urgent: boolean) => said.filter((message) => message.urgent === urgent).map(({ key, text }) => <div key={key}>{text}</div>);

  const runUndo = useCallback(
    async (id: string, undo: ToastUndo) => {
      store.api.dismiss(id);
      try {
        await undo.run();
      } catch (error) {
        store.api.show({ kind: "error", title: undoFailedTitle, retry: (failedId) => void runUndo(failedId, undo) });
        undo.onError?.(error);
        return;
      }
      store.undone(undoneTitle);
    },
    [store, undoneTitle, undoFailedTitle],
  );

  return (
    <Context.Provider value={store.api}>
      <RadixToast.Provider swipeDirection={phone ? "down" : "right"} announcerContainer={silent ?? undefined}>
        {children}
        {entries.map((e, i) => {
          const failed = e.kind === "error" && errorLook !== "slab";
          return (
            <RadixToast.Root
              key={e.id}
              open={e.open}
              onOpenChange={(open) => {
                if (!open) store.api.dismiss(e.id);
              }}
              // The toast follows the finger; Radix reports the offset, the style moves it.
              onSwipeMove={(ev) => {
                const { x, y } = ev.detail.delta;
                ev.currentTarget.style.transform = `translate(${x}px, ${y}px)`;
              }}
              onSwipeCancel={(ev) => {
                ev.currentTarget.style.transform = "";
              }}
              type={e.kind === "error" ? "foreground" : "background"}
              duration={e.ms}
              className="rt-toast"
              // Radix portals each toast into the viewport in mount order, so a later toast would
              // land last; the flex order puts the store's newest-first order on screen.
              style={{ order: i }}
              data-kind={e.kind}
              data-look={e.kind === "error" ? errorLook : undefined}
            >
              {failed ? (
                <span className="rt-toast__failed">
                  <Triangle />
                  {failedLabel}
                </span>
              ) : null}
              {e.kind === "error" && errorLook === "slab" ? <Triangle /> : null}
              {e.kind === "done" ? <Tick /> : null}
              <div className="rt-toast__body">
                <RadixToast.Title className="rt-toast__title">{e.title}</RadixToast.Title>
                {e.description ? <RadixToast.Description className="rt-toast__description">{e.description}</RadixToast.Description> : null}
                {e.kind === "working" ? (
                  <span className="rt-toast__bar" aria-hidden="true">
                    <span className="rt-toast__dots" />
                    <BandStrip run />
                  </span>
                ) : null}
                {e.kind === "error" && e.retry ? (
                  <div className="rt-toast__actions">
                    <ToastAction altText={`${retryLabel}: ${e.title}`}>
                      <Button
                        variant={errorLook === "slab" ? "secondary" : "primary"}
                        onClick={(ev) => {
                          // Action closes the toast by default; Retry keeps it for the Working step.
                          ev.preventDefault();
                          e.retry?.(e.id);
                        }}
                      >
                        {retryLabel}
                      </Button>
                    </ToastAction>
                  </div>
                ) : null}
              </div>
              {e.kind === "done" && e.undo ? (
                <ToastAction altText={`${e.undo.label ?? "Undo"}: ${e.title}`}>
                  <button type="button" className="rt-toast__undo" onClick={() => e.undo && void runUndo(e.id, e.undo)}>
                    {e.undo.label ?? "Undo"}
                  </button>
                </ToastAction>
              ) : null}
              <RadixToast.Close className="rt-toast__close" aria-label={closeLabel}>
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2.5" />
                </svg>
              </RadixToast.Close>
            </RadixToast.Root>
          );
        })}
        <RadixToast.Viewport className="rt-toast-viewport" label={label} />
      </RadixToast.Provider>
      <div hidden ref={setSilent} />
      <div className="rt-visually-hidden" role="status" aria-live="polite" aria-atomic="false">
        {say(false)}
      </div>
      <div className="rt-visually-hidden" aria-live="assertive" aria-atomic="false">
        {say(true)}
      </div>
    </Context.Provider>
  );
}

/**
 * Retry or Undo. It goes away when its toast changes in place; if it had the focus, the toast takes
 * it, so a keyboard or screen-reader user is not sent back to the top of the page (#249).
 */
function ToastAction({ altText, children }: { altText: string; children: ReactNode }): JSX.Element {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const button = ref.current;
    return () => {
      if (button && button === document.activeElement) button.closest<HTMLElement>(".rt-toast")?.focus();
    };
  }, []);
  return (
    <RadixToast.Action asChild altText={altText} ref={ref}>
      {children}
    </RadixToast.Action>
  );
}

function Triangle(): JSX.Element {
  return (
    <svg className="rt-toast__mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M10 2 19 18H1z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M10 8v4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="10" cy="15" r="1.3" fill="currentColor" />
    </svg>
  );
}

function Tick(): JSX.Element {
  return (
    <svg className="rt-toast__mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M3 10.5 8 15.5 17 5" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
