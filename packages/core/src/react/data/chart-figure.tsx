"use client";
import { type JSX, type ReactNode, useId, useState } from "react";
import { Skeleton } from "../feedback/skeleton-block";
import { ChartTable, type ChartTableProps } from "../internal/chart-table";
import { cx } from "../internal/cx";
import { useBuildOnce } from "../internal/use-build-once";
import { type Column, DataTable } from "../table/data-table";
import { NoData } from "./no-data";
import type { DataInk, DataScreen } from "./screens";
import { Swatch } from "./swatch";

/** One group's part of a chart. */
export interface DataSegment {
  /** The group's word. */
  label: string;
  /** Its ink: a slot from 1 to 8, or "other". */
  slot: DataInk;
  /** A screen for a sub-group, which shares its family's ink. */
  screen?: DataScreen;
  value: number;
}

/** A line across the chart at a value, with its word: a majority, a target. */
export interface DataMarker {
  value: number;
  label: string;
}

/** What every data chart takes. */
export interface DataChartProps extends ChartTableProps {
  /** The chart's name, shown above it. */
  title: string;
  /** What the numbers count: "seats". */
  unit?: string;
  /** Default "ready". An error keeps the last chart you pass under it. */
  status?: "ready" | "loading" | "empty" | "error";
  onRetry?: () => void;
  /** Under the chart: a sentence on how to read it, or a SourceLine. */
  note?: ReactNode;
  /** Number text. Default: the reader's own Intl.NumberFormat. */
  formatValue?: (n: number) => string;
  /** Words. Defaults "No data yet", "The data didn't load.", "Try again". */
  emptyLabel?: ReactNode;
  errorLabel?: string;
  retryLabel?: string;
  /** What a missing number says. Default "No data". */
  noDataLabel?: string;
  /** The table's first header. Default "Group". */
  groupLabel?: string;
  className?: string;
}

interface ChartFigureProps<T> extends DataChartProps {
  /** false draws the empty state. */
  hasData: boolean;
  /** Height of the loading block: the chart's own, so nothing jumps. */
  skeleton: number;
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  children: ReactNode;
}

/** The frame the data charts share: name, states, note, table and the one build. Internal. */
export function ChartFigure<T>({
  title,
  status = "ready",
  onRetry,
  note,
  tableControl,
  tableLabel,
  chartLabel,
  viewLabel,
  emptyLabel = "No data yet",
  errorLabel = "The data didn't load.",
  retryLabel = "Try again",
  className,
  hasData,
  skeleton,
  columns,
  rows,
  getRowId,
  children,
}: ChartFigureProps<T>): JSX.Element {
  const build = useBuildOnce<HTMLElement>();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  // A chart that comes back from its table is not new, so it doesn't build again.
  const [switched, setSwitched] = useState(false);
  const show = (next: boolean) => {
    setOpen(next);
    if (tableControl === "switch") setSwitched(true);
  };
  const drawn = hasData && (status === "ready" || status === "error");
  const table = <DataTable caption={title} captionHidden stack={false} columns={columns} rows={rows} getRowId={getRowId} />;
  return (
    <figure {...build} data-rt-build={switched ? "done" : build["data-rt-build"]} aria-labelledby={titleId} className={cx("rt-data", className)} aria-busy={status === "loading" || undefined}>
      <figcaption id={titleId} className="rt-data__title">{title}</figcaption>
      {status === "error" ? (
        <div className="rt-data__error" role="alert">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 1 15 14H1z" fill="currentColor" />
          </svg>
          <span>{errorLabel}</span>
          {onRetry ? (
            <button type="button" className="rt-data__act" onClick={onRetry}>
              {retryLabel}
            </button>
          ) : null}
        </div>
      ) : null}
      {status === "loading" ? <Skeleton height={skeleton} /> : null}
      {status === "empty" || (status === "ready" && !hasData) ? <NoData className="rt-data__none">{emptyLabel}</NoData> : null}
      {drawn ? (tableControl === "switch" && open ? table : children) : null}
      {note ? <div className="rt-data__note">{note}</div> : null}
      {drawn ? (
        <ChartTable {...{ tableControl, tableLabel, chartLabel, viewLabel }} open={open} onOpenChange={show}>
          {table}
        </ChartTable>
      ) : null}
    </figure>
  );
}

interface KeyItem {
  label: string;
  /** Without a slot or a step, the item has no data. */
  slot?: DataInk;
  /** A ramp step's fill, in place of a slot. */
  step?: string;
  screen?: DataScreen;
  value?: string;
}

/** A chart's key: a legend in a wide chart, a dotted list with the numbers in a narrow one. Internal. */
export function ChartKey({ items, marker, mark, className }: { items: readonly KeyItem[]; marker?: string; mark?: "square" | "dot"; className?: string }): JSX.Element {
  return (
    <ul className={cx("rt-legend rt-key", className)}>
      {items.map((item, i) => (
        <li key={i} className="rt-legend__item rt-key__item">
          {item.slot === undefined ? <span className="rt-key__step" style={{ backgroundColor: item.step }} /> : <Swatch slot={item.slot} screen={item.screen} mark={mark} />}
          <span>{item.label}</span>
          {item.value === undefined ? null : <b>{item.value}</b>}
        </li>
      ))}
      {marker ? (
        <li className="rt-legend__item rt-key__marker">
          <span>{marker}</span>
        </li>
      ) : null}
    </ul>
  );
}

/** A part of a whole in words. A part too small to round is never "0%". */
export const percent = (value: number, total: number): string => {
  const p = total > 0 ? (value / total) * 100 : 0;
  return p > 0 && p < 0.5 ? "<1%" : `${Math.round(p)}%`;
};

export const sum = (items: readonly { value: number }[]): number => items.reduce((n, i) => n + i.value, 0);
