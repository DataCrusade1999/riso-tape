"use client";
import type { CSSProperties, JSX } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, type DataChartProps } from "./chart-figure";
import { Ink } from "./ink";
import { NoData } from "./no-data";
import { type DataInk, type DataScreen, screenFill } from "./screens";

export interface CompareBarRow {
  label: string;
  slot: DataInk;
  screen?: DataScreen;
  /** null: no number, which is said and never drawn as zero. */
  before: number | null;
  after: number | null;
}

export interface CompareBarProps extends DataChartProps {
  rows: readonly CompareBarRow[];
  /** The two sets: "2006" and "2011". */
  beforeLabel: string;
  afterLabel: string;
}

/**
 * CompareBar (DESIGN.md 14.8, board G6): two sets side by side on one scale. The earlier one is an
 * outline in the group's ink, the later one solid, each with its number at its end. Client component.
 */
export function CompareBar({ rows, beforeLabel, afterLabel, ...props }: CompareBarProps): JSX.Element {
  const { groupLabel = "Group", noDataLabel = "No data" } = props;
  const format = useNumberFormat(props.formatValue);
  const max = Math.max(...rows.flatMap((r) => [r.before ?? 0, r.after ?? 0]), 0) || 1;
  const longest = Math.max(...rows.flatMap((r) => [r.before, r.after]).map((n) => (n === null ? 0 : format(n).length)), 0);
  const cell = (n: number | null) => (n === null ? noDataLabel : format(n));
  const bar = (row: CompareBarRow, value: number | null, set: "before" | "after", order: number) => {
    const shared = { className: "rt-compare__bar", "data-set": set, "data-rt-motion": "grow-x", style: { "--_r": String((value ?? 0) / max), "--_order": order } as CSSProperties };
    return (
      <span className="rt-compare__line" data-set={set}>
        {value === null ? null : set === "before" ? (
          <span {...shared} style={{ ...shared.style, borderColor: row.slot === "other" ? undefined : screenFill(row.slot) }} />
        ) : (
          <Ink {...shared} slot={row.slot} screen={row.screen} />
        )}
        <span className="rt-visually-hidden">{set === "before" ? beforeLabel : afterLabel}: </span>
        {value === null ? <NoData>{noDataLabel}</NoData> : <span className="rt-data__value">{format(value)}</span>}
      </span>
    );
  };
  return (
    <ChartFigure
      {...props}
      hasData={rows.length > 0}
      skeleton={44 * Math.max(rows.length, 3)}
      rows={[...rows]}
      getRowId={(r) => r.label}
      columns={[
        { id: "group", header: groupLabel, cell: (r) => r.label },
        { id: "before", header: beforeLabel, numeric: true, cell: (r) => cell(r.before) },
        { id: "after", header: afterLabel, numeric: true, cell: (r) => cell(r.after) },
      ]}
    >
      <ul className="rt-data__rows" style={{ "--_len": longest } as CSSProperties}>
        {rows.map((r, i) => (
          <li key={r.label} className="rt-data__row">
            <span className="rt-data__name">{r.label}</span>
            <span>
              {bar(r, r.before, "before", i)}
              {bar(r, r.after, "after", i)}
            </span>
          </li>
        ))}
      </ul>
      <p className="rt-legend rt-compare__key" aria-hidden="true">
        <span className="rt-legend__item" data-set="before">
          {beforeLabel}
        </span>
        <span className="rt-legend__item" data-set="after">
          {afterLabel}
        </span>
      </p>
    </ChartFigure>
  );
}
