"use client";
import type { CSSProperties, JSX } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, type DataChartProps, type DataSegment, sum } from "./chart-figure";
import { Ink } from "./ink";
import { Legend } from "./legend";

export interface SmallMultiplesRow {
  /** The item: a region, a year. */
  label: string;
  /** Under it: "80 seats". */
  detail?: string;
  segments: readonly DataSegment[];
}

export interface SmallMultiplesProps extends DataChartProps {
  rows: readonly SmallMultiplesRow[];
}

/**
 * SmallMultiples (DESIGN.md 14.8, board G6): one share bar for each item, all on one scale, so a
 * longer bar is a bigger total. One legend serves them all. Client component.
 */
export function SmallMultiples({ rows, ...props }: SmallMultiplesProps): JSX.Element {
  const { groupLabel = "Group", noDataLabel = "No data" } = props;
  const format = useNumberFormat(props.formatValue);
  const max = Math.max(...rows.map((r) => sum(r.segments)), 0) || 1;
  const groups = [...new Map(rows.flatMap((r) => r.segments.map((s) => [s.label, s] as const))).values()];
  return (
    <ChartFigure
      {...props}
      hasData={rows.length > 0}
      skeleton={58 * Math.max(rows.length, 3)}
      rows={[...rows]}
      getRowId={(r) => r.label}
      columns={[
        { id: "label", header: groupLabel, cell: (r) => r.label },
        ...groups.map((g) => ({
          id: `group-${g.label}`,
          header: g.label,
          numeric: true,
          cell: (r: SmallMultiplesRow) => {
            const s = r.segments.find((x) => x.label === g.label);
            return s ? format(s.value) : noDataLabel;
          },
        })),
      ]}
    >
      <ul className="rt-data__rows">
        {rows.map((r, i) => (
          <li key={r.label} className="rt-data__row rt-multiples__row">
            <span className="rt-data__name">
              {r.label}
              {r.detail ? <small>{r.detail}</small> : null}
            </span>
            <span>
              <span className="rt-multiples__bar" data-rt-motion="grow-x" style={{ inlineSize: `${(sum(r.segments) / max) * 100}%`, "--_order": i } as CSSProperties}>
                {r.segments.map((s) => (
                  <Ink key={s.label} slot={s.slot} screen={s.screen} style={{ flexGrow: s.value / (sum(r.segments) || 1) }} />
                ))}
              </span>
              <span className="rt-visually-hidden">{r.segments.map((s) => `${s.label} ${format(s.value)}`).join(", ")}</span>
            </span>
          </li>
        ))}
      </ul>
      <Legend items={groups} />
    </ChartFigure>
  );
}
