"use client";
import { Toggle } from "radix-ui";
import { type ComponentProps, type JSX, memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "../button/button";
import { cx } from "../internal/cx";
import { useMedia } from "../internal/use-media";
import { useTick, useTickPeriod } from "../internal/use-tick";

export type LogResult = "allowed" | "cached" | "blocked";

export interface LogRow {
  /** Unique and stable: rows are matched by id between ticks. */
  id: string;
  at: Date | number;
  /** Where it came from: a device, a service, a branch. */
  source: string;
  /** What it was about: a domain, an order, a build. Monospaced. */
  subject: string;
  /** "allowed", "cached" or "blocked", or a key of the log's `results`. */
  result: string;
}

/** @deprecated Use LogRow, whose `subject` replaces `domain`. Removed in 1.0. */
export interface LogEntry {
  id: string;
  at: Date | number;
  source: string;
  domain: string;
  result: LogResult;
}

/**
 * How a result is drawn. solid and dotted: an outline. mark: the two-ink square. failed: the
 * failure fill with its square, for failures only.
 */
export type LogResultLook = "solid" | "dotted" | "mark" | "failed";

export interface LogResultStyle {
  /** The word shown in the row. */
  label: string;
  /** Default "solid". */
  look?: LogResultLook;
}

export interface LiveLogProps extends Omit<ComponentProps<"div">, "children" | "results"> {
  /** Newest first. May change faster than the tick; the list updates once per tick. */
  entries: readonly (LogRow | LogEntry)[];
  /** The words and looks of the log's results, by key. Default: the DNS set (Allowed, Cached, Blocked). */
  results?: Readonly<Record<string, LogResultStyle>>;
  /** Accessible name of the log. */
  label: string;
  /** "error" keeps the frame and shows the error block with Retry; "loading" shows skeleton rows. Default "live". */
  status?: "live" | "loading" | "error";
  /** Error text. Default "The log stopped updating." */
  errorLabel?: string;
  onRetry?: () => void;
  /** Rows shown. Default 12, or 8 at 600px and below. */
  maxRows?: number;
  /** Shown before the first entry. Default "Waiting for the first query". */
  emptyLabel?: string;
  /** Controlled user pause (the Pause and Resume toggle). */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Minimum time between two "N new queries" announcements. Default 10000. */
  announceEveryMs?: number;
  /** What a screen reader hears when rows arrive. Default "1 new query", "3 new queries". */
  newLabel?: (count: number) => string;
  /** The bar while rows wait. Default "Paused. 3 new.", or "Paused while you read. 3 new." */
  waitingLabel?: (count: number, paused: boolean) => string;
  /** Default "Pause". */
  pauseLabel?: string;
  /** Default "Resume". */
  resumeLabel?: string;
  /** Default "Catch up". */
  catchUpLabel?: string;
  /** Default "Retry". */
  retryLabel?: string;
  /** Said while loading. Default "Loading". */
  loadingLabel?: string;
}

type Row = LogRow | LogEntry;

const DNS_RESULTS: Record<string, LogResultStyle> = {
  allowed: { label: "Allowed" },
  cached: { label: "Cached", look: "dotted" },
  blocked: { label: "Blocked", look: "mark" },
};
const nodeEnv = (): string | undefined =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
const newQueries = (n: number) => `${n} new ${n === 1 ? "query" : "queries"}`;
const waitingWords = (n: number, paused: boolean) => `${paused ? "Paused" : "Paused while you read"}. ${n} new.`;

const two = (n: number) => String(n).padStart(2, "0");
const clock = (at: Date | number) => {
  const d = typeof at === "number" ? new Date(at) : at;
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
};

// False while the server renders and while the client hydrates, true afterwards: local clock
// times differ between server and browser time zones, so they appear only after hydration.
const noop = () => () => {};
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

/** Whether the next window holds exactly the rows (and entry objects) already shown. */
const sameRows = (next: readonly Row[], shown: readonly Row[]) => next.length === shown.length && next.every((e, i) => e === shown[i]);

/** How many entries are newer than the newest one shown. */
function countNewer(entries: readonly Row[], shown: readonly Row[]): number {
  if (shown.length === 0) return entries.length;
  const i = entries.findIndex((e) => e.id === shown[0]!.id);
  return i === -1 ? entries.length : i;
}

/**
 * Live log (DESIGN.md 3.15, plan 3.16): a `role="log"` frame (aria-live off) around a list of
 * the newest rows, updated once per tick. It freezes while the pointer is over it or focus is
 * inside, and while paused, with a "Paused while you read. 3 new." bar and Catch up. A hidden
 * polite region says "N new queries" at most every 10 seconds. The words default to a DNS log's;
 * `results` and the label props fit it to any other. Client component.
 */
export function LiveLog({
  entries,
  results = DNS_RESULTS,
  label,
  status = "live",
  errorLabel = "The log stopped updating.",
  onRetry,
  maxRows,
  emptyLabel = "Waiting for the first query",
  paused: pausedProp,
  onPausedChange,
  announceEveryMs = 10_000,
  newLabel = newQueries,
  waitingLabel = waitingWords,
  pauseLabel = "Pause",
  resumeLabel = "Resume",
  catchUpLabel = "Catch up",
  retryLabel = "Retry",
  loadingLabel = "Loading",
  className,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...rest
}: LiveLogProps): JSX.Element {
  const phone = useMedia("(max-width: 600px)");
  const rows = maxRows ?? (phone ? 8 : 12);
  const tick = useTick(useTickPeriod());

  const [pausedState, setPausedState] = useState(false);
  const paused = pausedProp ?? pausedState;
  const setPaused = (p: boolean) => {
    if (pausedProp === undefined) setPausedState(p);
    onPausedChange?.(p);
  };
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const frozen = paused || hovered || focused;

  const [shown, setShown] = useState<readonly Row[]>(() => entries.slice(0, rows));
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const [pending, setPending] = useState(0);
  const [spoken, setSpoken] = useState("");
  const pauseRef = useRef<HTMLButtonElement>(null);
  // A smaller cap (the phone query after hydration, or a new maxRows) trims the rows at once
  // instead of on the next tick; a larger one fills on the next tick.
  useEffect(() => {
    if (shown.length > rows) setShown((s) => s.slice(0, rows));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reacts to the cap only
  }, [rows]);
  const old = entries.some((e) => !("subject" in e));
  useEffect(() => {
    if (old && nodeEnv() !== "production") console.warn("riso-tape LiveLog: name each row's text `subject`; `domain` (LogEntry) is deprecated and goes in 1.0.");
  }, [old]);
  const latest = useRef(entries);
  latest.current = entries;
  const unspoken = useRef(0);
  const lastSpoke = useRef(Number.NEGATIVE_INFINITY);
  const trailing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const restore = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const everyMs = useRef(announceEveryMs);
  everyMs.current = announceEveryMs;
  const words = useRef(newLabel);
  words.current = newLabel;
  useEffect(
    () => () => {
      clearTimeout(trailing.current);
      clearTimeout(restore.current);
    },
    [],
  );

  // Speaks the pending count at most once per announceEveryMs; a count held back by the throttle
  // is flushed by a trailing timer. The region is cleared first and refilled in a later task, so
  // the same words ("1 new query") twice in a row still reach the screen reader.
  const announce = () => {
    if (unspoken.current === 0 || trailing.current !== undefined) return;
    const wait = lastSpoke.current + everyMs.current - Date.now();
    if (wait > 0) {
      trailing.current = setTimeout(() => {
        trailing.current = undefined;
        announce();
      }, wait);
      return;
    }
    const n = unspoken.current;
    unspoken.current = 0;
    lastSpoke.current = Date.now();
    setSpoken("");
    clearTimeout(restore.current);
    restore.current = setTimeout(() => setSpoken(words.current(n)), 50);
  };

  // Shows the newest window. Counts every entry newer than the newest row shown, not only the
  // ones that fit in the window, and feeds that count to the announcement.
  const apply = () => {
    const all = latest.current;
    const next = all.slice(0, rows);
    const newer = countNewer(all, shown);
    const before = new Set(shown.map((e) => e.id));
    setShown(next);
    setFresh(new Set(shown.length === 0 ? [] : next.filter((e) => !before.has(e.id)).map((e) => e.id)));
    setPending(0);
    if (shown.length > 0) unspoken.current += newer;
    announce();
  };

  // One update per tick: apply the newest rows, or count what waits while frozen. Any change in
  // the visible window (new, removed or replaced entries) is applied, not only new ones.
  useEffect(() => {
    if (tick === 0) return;
    const newer = countNewer(latest.current, shown);
    if (frozen) {
      if (newer !== pending) setPending(newer);
      return;
    }
    if (sameRows(latest.current.slice(0, rows), shown)) return;
    apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per tick by design
  }, [tick]);

  const empty = status === "live" && shown.length === 0;

  return (
    // Hover and focus freeze the whole log, bar included, so the pointer or focus can reach
    // Catch up without the freeze (and the button) going away.
    <div
      {...rest}
      className={cx("rt-log", className)}
      data-status={status}
      data-paused={paused ? "" : undefined}
      onPointerEnter={(e) => {
        setHovered(true);
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        setHovered(false);
        onPointerLeave?.(e);
      }}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        onBlur?.(e);
      }}
    >
      <div className="rt-log__bar">
        <Toggle.Root ref={pauseRef} className="rt-log__pause" pressed={paused} onPressedChange={setPaused}>
          {paused ? resumeLabel : pauseLabel}
        </Toggle.Root>
        {frozen && pending > 0 ? (
          <p className="rt-log__waiting">
            <span>{waitingLabel(pending, paused)}</span>
            <Button
              variant="ghost"
              className="rt-log__catch-up"
              onClick={(e) => {
                // Catch up unmounts itself, and a removed element fires no blur, so focus on it
                // would leave the log frozen. Move that focus to Pause, which stays mounted.
                if (document.activeElement === e.currentTarget) pauseRef.current?.focus();
                apply();
              }}
            >
              {catchUpLabel}
            </Button>
          </p>
        ) : null}
      </div>
      <div
        role="log"
        aria-live="off"
        aria-label={label}
        className="rt-log__frame"
        style={{ "--_rows": rows } as ComponentProps<"div">["style"]}
      >
        {status === "error" ? (
          <div className="rt-error rt-log__error">
            <span>{errorLabel}</span>
            {onRetry ? (
              <Button variant="secondary" onClick={onRetry}>
                {retryLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
        {status === "loading" ? (
          <div className="rt-log__skeleton" aria-busy="true">
            <span className="rt-visually-hidden">{loadingLabel}</span>
          </div>
        ) : empty ? (
          <p className="rt-log__empty">{emptyLabel}</p>
        ) : (
          <Rows entries={shown} results={results} fresh={fresh} />
        )}
      </div>
      <span role="status" className="rt-visually-hidden">
        {paused ? "" : spoken}
      </span>
    </div>
  );
}

const Rows = memo(function Rows({ entries, results, fresh }: { entries: readonly Row[]; results: Readonly<Record<string, LogResultStyle>>; fresh: ReadonlySet<string> }): JSX.Element {
  return (
    <ul className="rt-log__list">
      {entries.map((e) => (
        <LogLine key={e.id} entry={e} result={results[e.result] ?? { label: e.result }} fresh={fresh.has(e.id)} />
      ))}
    </ul>
  );
});

function LogLine({ entry, result: { label, look = "solid" }, fresh }: { entry: Row; result: LogResultStyle; fresh: boolean }): JSX.Element {
  const [open, setOpen] = useState(false);
  const hydrated = useHydrated();
  // An invalid date would throw in toISOString and take the whole log down, so the row shows a dash instead.
  const at = new Date(entry.at);
  const valid = !Number.isNaN(at.getTime());
  const subject = "subject" in entry ? entry.subject : entry.domain;
  return (
    <li className="rt-log__row" data-new={fresh ? "" : undefined} data-open={open ? "" : undefined}>
      <time className="rt-log__time" dateTime={valid ? at.toISOString() : undefined}>
        {hydrated ? (valid ? clock(at) : "--:--:--") : ""}
      </time>
      <span className="rt-log__source">{entry.source}</span>
      <span className="rt-log__domain">{subject}</span>
      <button type="button" className="rt-log__domain-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {subject}
      </button>
      <span className="rt-log__result" data-result={entry.result} data-look={look}>
        {look === "mark" ? <span className="rt-log__mark" aria-hidden="true" /> : null}
        {look === "failed" ? <span className="rt-log__square" aria-hidden="true" /> : null}
        {label}
      </span>
    </li>
  );
}
