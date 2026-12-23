"use client";
import { Tooltip as RadixTooltip } from "radix-ui";
import { type JSX, type KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "../button/button";
import { Skeleton } from "../feedback/skeleton-block";
import { ChartTable, type ChartTableProps } from "../internal/chart-table";
import { cx } from "../internal/cx";
import { useMedia } from "../internal/use-media";
import { useHydrated, useNumberFormat } from "../internal/use-number-format";
import { useTick, useTickPeriod } from "../internal/use-tick";
import { DataTable } from "../table/data-table";
import { ChartBar } from "./chart-bar";

export interface ChartPoint {
  at: number | Date;
  /** null is a missing report: a gap, never zero, never interpolated. */
  value: number | null;
  /** 0 to 1: the part of the value drawn in the second ink. */
  share?: number;
}

export interface LiveChartProps extends ChartTableProps {
  /** Newest last; the chart shows the last 40 (24 on phones). */
  points: readonly ChartPoint[];
  /** Fixed top of the Y scale. */
  yMax: number;
  /** "queries", used in text. */
  unit: string;
  /** The chart's name: "Queries per second". */
  title: string;
  /**
   * What the second ink means, such as "blocked": gives the legend a second key and names the
   * share in the readout, tooltips and table. Set it whenever points carry a share; without it
   * they say "overprint".
   */
  shareLabel?: string;
  status: "live" | "paused" | "stale" | "error" | "loading" | "empty";
  /** "14:32", shown when paused. */
  pausedSince?: string;
  /** The expected report interval, shown in the empty state. */
  intervalSeconds: number;
  onRetry?: () => void;
  /** fill: grows with its row (240 to 520px). */
  height?: "fixed" | "fill";
  /** Time text for tooltips, the readout and the table. Default HH:MM:SS. */
  formatTime?: (at: Date) => string;
  /** Number text. Default Intl.NumberFormat. */
  formatValue?: (n: number) => string;
  /** Labels. */
  olderLabel?: string;
  newestLabel?: string;
  noReportLabel?: string;
  errorLabel?: string;
  retryLabel?: string;
  emptyTitle?: string;
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const defaultTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
// Server and hydration render: UTC, so the text matches whatever the server's and browser's zones;
// the local default takes over after hydration (useNumberFormat does the same for numbers).
const stableTime = (d: Date) => `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
const SUMMARY_EVERY_MS = 30_000;

/**
 * LiveChart (plan 3.15): bars drawn with plain elements in a 2px navy frame, a 3px baseline and
 * a 25% gridline. It snapshots `points` once per tick, so React renders at the tick rate however
 * fast reports arrive. The plot is one tab stop: arrows move the active bar, Home and End jump,
 * Esc clears, and the readout line below says its value. "Show as table" opens a DataTable.
 * The caller renders the Live badge; the chart only draws. Client component.
 */
export function LiveChart({
  points,
  yMax,
  unit,
  title,
  shareLabel,
  status,
  pausedSince,
  intervalSeconds,
  onRetry,
  tableControl,
  tableLabel,
  chartLabel,
  viewLabel,
  height = "fixed",
  formatTime: formatTimeProp,
  formatValue: formatValueProp,
  olderLabel = "Older",
  newestLabel = "Newest",
  noReportLabel = "No report",
  errorLabel = "The chart couldn't update.",
  retryLabel = "Try again",
  emptyTitle = "No reports yet",
  className,
}: LiveChartProps): JSX.Element {
  const hydrated = useHydrated();
  const formatTime = formatTimeProp ?? (hydrated ? defaultTime : stableTime);
  const formatValue = useNumberFormat(formatValueProp);
  const phone = useMedia("(max-width: 600px)");
  const coarse = useMedia("(pointer: coarse)");
  const count = phone ? 24 : 40;
  const readoutId = useId();
  const [tableOpen, setTableOpen] = useState(false);

  // Snapshot on the tick; paused freezes the bars.
  const tick = useTick(useTickPeriod());
  const latest = useRef(points);
  latest.current = points;
  const [snap, setSnap] = useState(points);
  useEffect(() => {
    if (status !== "paused") setSnap(latest.current);
  }, [tick, status]);

  const shown = useMemo(
    () => snap.slice(-count).map((p) => ({ at: +p.at, value: p.value, share: p.share })),
    [snap, count],
  );

  const [active, setActive] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const onHover = useCallback((at: number | null) => setHovered(at), []);
  // A tap outside the bars lets go of a tapped bar (touch never sends the leave that a mouse does).
  const barsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hovered === null) return;
    const onDown = (e: PointerEvent) => {
      if (!barsRef.current?.contains(e.target as Node)) setHovered(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [hovered]);
  const activeIndex = active === null ? null : Math.min(active, shown.length - 1);
  const activeAt = activeIndex === null ? null : shown[activeIndex]?.at;

  const describe = (p: { at: number; value: number | null; share?: number }) =>
    p.value === null
      ? `${noReportLabel} at ${formatTime(new Date(p.at))}`
      : `${formatValue(p.value)} ${unit} at ${formatTime(new Date(p.at))}${p.share !== undefined ? `, ${Math.round(p.share * 100)}% ${shareLabel ?? "overprint"}` : ""}`;

  // The accessible summary changes at most every 30 seconds, never per tick.
  const summaryNow = useMemo(() => {
    const real = shown.filter((p) => p.value !== null) as { value: number }[];
    if (!real.length) return `${title}: ${emptyTitle.toLowerCase()}`;
    const last = real[real.length - 1]?.value ?? 0;
    const max = Math.max(...real.map((p) => p.value));
    return `${title}: newest ${formatValue(last)} ${unit}, highest ${formatValue(max)} in the last ${shown.length} reports`;
  }, [shown, title, unit, emptyTitle, formatValue]);
  const [summary, setSummary] = useState(summaryNow);
  const lastSummary = useRef(0);
  useEffect(() => {
    const now = Date.now();
    if (now - lastSummary.current >= SUMMARY_EVERY_MS) {
      lastSummary.current = now;
      setSummary(summaryNow);
    }
  }, [summaryNow]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!shown.length) return;
    const last = shown.length - 1;
    const cur = activeIndex ?? last;
    let next: number | null | undefined;
    if (e.key === "ArrowLeft") next = activeIndex === null ? last : Math.max(0, cur - 1);
    else if (e.key === "ArrowRight") next = activeIndex === null ? last : Math.min(last, cur + 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else if (e.key === "Escape") next = null;
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
    if (next === null) setHovered(null);
  };

  const newest = shown[shown.length - 1];
  const focus = activeIndex !== null ? shown[activeIndex] : hovered !== null ? shown.find((p) => p.at === hovered) : undefined;
  const readout =
    status === "paused"
      ? `Paused since ${pausedSince ?? formatTime(new Date(newest?.at ?? Date.now()))}`
      : focus
        ? describe(focus)
        : newest
          ? `${newestLabel}: ${describe(newest)}`
          : "";

  const failure =
    status === "error" ? (
      <div className="rt-chart__error" role="alert">
        <p className="rt-chart__error-message">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 1 15 14H1z" fill="currentColor" />
          </svg>
          {errorLabel}
        </p>
        {onRetry ? (
          <Button variant="primary" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
      </div>
    ) : null;

  let plot: JSX.Element;
  if (status === "loading") {
    plot = (
      <div className="rt-chart__plot" aria-busy="true">
        <div className="rt-chart__bars" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className="rt-chart__slot">
              <Skeleton className="rt-chart__skeleton" style={{ blockSize: `${30 + ((i * 37) % 60)}%` }} />
            </span>
          ))}
        </div>
      </div>
    );
  } else if (status === "empty") {
    plot = (
      <div className="rt-chart__plot rt-chart__plot--empty">
        <p className="rt-chart__empty-title">{emptyTitle}</p>
        <p>Reports arrive every {intervalSeconds} seconds.</p>
      </div>
    );
  } else {
    plot = (
      <div className="rt-chart__plot" data-dimmed={status === "error" ? "" : undefined}>
        <span className="rt-chart__grid" aria-hidden="true" />
        <div
          ref={barsRef}
          className="rt-chart__bars"
          role="group"
          tabIndex={status === "error" ? -1 : 0}
          aria-label={summary}
          aria-describedby={readoutId}
          onKeyDown={onKeyDown}
          onBlur={() => {
            setActive(null);
            setHovered(null);
          }}
        >
          <span aria-hidden="true" className="rt-chart__bars-inner">
            {shown.map((p) => (
              <ChartBar
                key={p.at}
                at={p.at}
                value={p.value}
                share={p.share}
                yMax={yMax}
                active={activeAt === p.at || (activeAt === null && hovered === p.at)}
                text={describe(p)}
                tooltip={!coarse}
                onHover={onHover}
              />
            ))}
          </span>
        </div>
        {failure}
      </div>
    );
  }

  // Drawn only while it is open: it would render again on every tick.
  const hasTable = status !== "loading" && status !== "empty";
  const table =
    hasTable && tableOpen ? (
      <DataTable
        caption={title}
        captionHidden
        rows={[...shown].reverse()}
        getRowId={(p) => String(p.at)}
        columns={[
          { id: "at", header: "Time", cell: (p) => formatTime(new Date(p.at)) },
          { id: "value", header: unit, numeric: true, cell: (p) => (p.value === null ? noReportLabel : formatValue(p.value)) },
          ...(shown.some((p) => p.share !== undefined)
            ? [{ id: "share", header: shareLabel ?? "Overprint", numeric: true, cell: (p: (typeof shown)[number]) => (p.share === undefined || p.value === null ? "" : `${Math.round(p.share * 100)}%`) }]
            : []),
        ]}
      />
    ) : null;

  return (
    <RadixTooltip.Provider delayDuration={0}>
      <figure className={cx("rt-chart", className)} data-height={height} data-status={status}>
        <figcaption className="rt-chart__legend">
          <span className="rt-chart__title">{title}</span>
          <span className="rt-chart__keys">
            <span className="rt-chart__key">
              <span className="rt-chart__swatch" aria-hidden="true" />
              {unit}
            </span>
            {shareLabel ? (
              <span className="rt-chart__key">
                <span className="rt-chart__swatch" aria-hidden="true">
                  <span className="rt-chart__share" />
                </span>
                {shareLabel}
              </span>
            ) : null}
          </span>
        </figcaption>
        {tableControl === "switch" && table ? (
          <div className="rt-chart__table">
            {failure}
            {table}
          </div>
        ) : (
          <div className="rt-chart__frame">
            {plot}
            <div className="rt-chart__axis" aria-hidden="true">
              <span>{olderLabel}</span>
              <span>{newestLabel}</span>
            </div>
          </div>
        )}
        <p id={readoutId} className="rt-chart__readout" aria-live="off">
          {readout}
        </p>
        {/* The readout stays quiet as reports stream in; only the bar the keys move to is announced. */}
        <span className="rt-visually-hidden" aria-live="polite">
          {activeIndex !== null && focus ? describe(focus) : ""}
        </span>
        {hasTable ? (
          <ChartTable {...{ tableControl, tableLabel, chartLabel, viewLabel }} open={tableOpen} onOpenChange={setTableOpen}>
            {table}
          </ChartTable>
        ) : null}
      </figure>
    </RadixTooltip.Provider>
  );
}
