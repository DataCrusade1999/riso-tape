"use client";
import { Toggle } from "radix-ui";
import { type ComponentProps, type JSX, memo, useEffect, useRef, useState } from "react";
import { Button } from "../button/button";
import { cx } from "../internal/cx";
import { useMedia } from "../internal/use-media";
import { useTick, useTickPeriod } from "../internal/use-tick";

export type LogResult = "allowed" | "cached" | "blocked";

export interface LogEntry {
  /** Unique and stable: rows are matched by id between ticks. */
  id: string;
  at: Date | number;
  source: string;
  domain: string;
  result: LogResult;
}

export interface LiveLogProps extends Omit<ComponentProps<"div">, "children"> {
  /** Newest first. May change faster than the tick; the list updates once per tick. */
  entries: LogEntry[];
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
}

const RESULT_WORDS: Record<LogResult, string> = { allowed: "Allowed", cached: "Cached", blocked: "Blocked" };

const two = (n: number) => String(n).padStart(2, "0");
const clock = (at: Date | number) => {
  const d = typeof at === "number" ? new Date(at) : at;
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
};

/** How many entries are newer than the newest one shown. */
function countNewer(entries: LogEntry[], shown: LogEntry[]): number {
  if (shown.length === 0) return entries.length;
  const i = entries.findIndex((e) => e.id === shown[0]!.id);
  return i === -1 ? entries.length : i;
}

/**
 * Live log (DESIGN.md 3.15, plan 3.16): a `role="log"` frame (aria-live off) around a list of
 * the newest rows, updated once per tick. It freezes while the pointer is over it or focus is
 * inside, and while paused, with a "Paused while you read. 3 new." bar and Catch up. A hidden
 * polite region says "N new queries" at most every 10 seconds. Client component.
 */
export function LiveLog({
  entries,
  label,
  status = "live",
  errorLabel = "The log stopped updating.",
  onRetry,
  maxRows,
  emptyLabel = "Waiting for the first query",
  paused: pausedProp,
  onPausedChange,
  announceEveryMs = 10_000,
  className,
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

  const [shown, setShown] = useState<LogEntry[]>(() => entries.slice(0, rows));
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const [pending, setPending] = useState(0);
  const [spoken, setSpoken] = useState("");
  const latest = useRef(entries);
  latest.current = entries;
  const unspoken = useRef(0);
  const lastSpoke = useRef(Number.NEGATIVE_INFINITY);

  const apply = () => {
    const next = latest.current.slice(0, rows);
    const before = new Set(shown.map((e) => e.id));
    const added = next.filter((e) => !before.has(e.id));
    setShown(next);
    setFresh(new Set(shown.length === 0 ? [] : added.map((e) => e.id)));
    setPending(0);
    return added.length;
  };

  // One update per tick: apply the newest rows, or count what waits while frozen.
  useEffect(() => {
    if (tick === 0) return;
    const newer = countNewer(latest.current, shown);
    if (frozen) {
      if (newer !== pending) setPending(newer);
      return;
    }
    if (newer === 0 && shown.length === Math.min(rows, latest.current.length)) return;
    unspoken.current += apply();
    const now = Date.now();
    if (unspoken.current > 0 && now - lastSpoke.current >= announceEveryMs) {
      setSpoken(`${unspoken.current} new ${unspoken.current === 1 ? "query" : "queries"}`);
      unspoken.current = 0;
      lastSpoke.current = now;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per tick by design
  }, [tick]);

  const empty = status === "live" && shown.length === 0;
  const pauseWords = paused ? "Paused" : "Paused while you read";

  return (
    <div {...rest} className={cx("rt-log", className)} data-status={status} data-paused={paused ? "" : undefined}>
      <div className="rt-log__bar">
        <Toggle.Root className="rt-log__pause" pressed={paused} onPressedChange={setPaused}>
          {paused ? "Resume" : "Pause"}
        </Toggle.Root>
        {frozen && pending > 0 ? (
          <p className="rt-log__waiting">
            <span>
              {pauseWords}. {pending} new.
            </span>
            <Button variant="ghost" className="rt-log__catch-up" onClick={() => apply()}>
              Catch up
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
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
      >
        {status === "error" ? (
          <div className="rt-error rt-log__error">
            <span>{errorLabel}</span>
            {onRetry ? (
              <Button variant="secondary" onClick={onRetry}>
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}
        {status === "loading" ? (
          <div className="rt-log__skeleton" aria-busy="true">
            <span className="rt-visually-hidden">Loading</span>
          </div>
        ) : empty ? (
          <p className="rt-log__empty">{emptyLabel}</p>
        ) : (
          <Rows entries={shown} fresh={fresh} />
        )}
      </div>
      <span role="status" className="rt-visually-hidden">
        {paused ? "" : spoken}
      </span>
    </div>
  );
}

const Rows = memo(function Rows({ entries, fresh }: { entries: LogEntry[]; fresh: ReadonlySet<string> }): JSX.Element {
  return (
    <ul className="rt-log__list">
      {entries.map((e) => (
        <Row key={e.id} entry={e} fresh={fresh.has(e.id)} />
      ))}
    </ul>
  );
});

function Row({ entry, fresh }: { entry: LogEntry; fresh: boolean }): JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <li className="rt-log__row" data-new={fresh ? "" : undefined} data-open={open ? "" : undefined}>
      <span className="rt-log__time">{clock(entry.at)}</span>
      <span className="rt-log__source">{entry.source}</span>
      <span className="rt-log__domain">{entry.domain}</span>
      <button type="button" className="rt-log__domain-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {entry.domain}
      </button>
      <span className="rt-log__result" data-result={entry.result}>
        {entry.result === "blocked" ? <span className="rt-log__mark" aria-hidden="true" /> : null}
        {RESULT_WORDS[entry.result]}
      </span>
    </li>
  );
}
