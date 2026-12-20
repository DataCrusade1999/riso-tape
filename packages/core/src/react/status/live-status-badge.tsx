"use client";
import { type JSX, useEffect, useRef, useState } from "react";
import { useBeat } from "../internal/use-beat";
import { STATUS_WORDS, StatusBadge, type StatusBadgeProps } from "./status-badge";

export interface LiveStatusBadgeProps extends Omit<StatusBadgeProps, "glyph"> {
  /** Announce changes through a polite live region, at most once per announceEveryMs. Use only where the status changes live. */
  announce?: boolean;
  /** Minimum time between two announcements. Default 10000. */
  announceEveryMs?: number;
  /** Live only: the dot beats on each report instead of staying still. */
  heartbeat?: boolean;
  /** Changes on every report, to beat the dot. */
  reportKey?: string | number;
}

/**
 * A StatusBadge that changes live (plan 3.8). With `announce`, a visually hidden
 * `role="status"` region speaks the newest word, at most once per announceEveryMs; nothing is
 * spoken on mount. Client component.
 */
export function LiveStatusBadge({ announce = false, announceEveryMs = 10_000, heartbeat = false, reportKey, ...badge }: LiveStatusBadgeProps): JSX.Element {
  const word = badge.label ?? STATUS_WORDS[badge.status];
  const [beat, beatRef] = useBeat(reportKey, heartbeat && badge.status === "live");
  const [spoken, setSpoken] = useState("");
  const lastAt = useRef(Number.NEGATIVE_INFINITY);
  // Compare with the last word spoken (or shown on mount) rather than counting effect runs, so
  // StrictMode's replayed mount effect stays silent too. It is set when the word is spoken, not
  // when it is queued: a cancelled queue (announceEveryMs changed, or a new word) then retries.
  const lastWord = useRef(word);
  useEffect(() => {
    if (!announce || word === lastWord.current) return;
    const wait = lastAt.current + announceEveryMs - Date.now();
    const speak = () => {
      lastAt.current = Date.now();
      lastWord.current = word;
      setSpoken(word);
    };
    if (wait <= 0) {
      speak();
      return;
    }
    const id = setTimeout(speak, wait);
    return () => clearTimeout(id);
  }, [announce, announceEveryMs, word]);

  const glyph =
    heartbeat && badge.status === "live" ? (
      <span className="rt-beat-dot rt-status__glyph" data-status="live" data-beat={beat} ref={beatRef} aria-hidden="true" />
    ) : undefined;

  return (
    <>
      <StatusBadge {...badge} glyph={glyph} />
      {announce ? (
        <span role="status" className="rt-visually-hidden">
          {spoken}
        </span>
      ) : null}
    </>
  );
}
