"use client";
import type { CSSProperties, JSX } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, type DataChartProps } from "./chart-figure";
import { Ink } from "./ink";
import { NoData } from "./no-data";
import type { DataInk, DataScreen } from "./screens";

export interface DeltaBarRow {
  label: string;
  slot: DataInk;
  screen?: DataScreen;
  /** The change, signed. null: no number to compare with. */
  value: number | null;
}

export interface DeltaBarProps extends DataChartProps {
  /** In any order: drawn from the largest gain to the largest loss. */
  rows: readonly DeltaBarRow[];
}

const Triangle = ({ up }: { up: boolean }): JSX.Element => (
  <svg className="rt-delta__sign" viewBox="0 0 10 8" aria-hidden="true" focusable="false">
    <path d={up ? "M5 0l5 8H0z" : "M0 0h10L5 8z"} fill="currentColor" />
  </svg>
);

/**
 * DeltaBar (DESIGN.md 14.8, board G6): gains and losses around a zero line. The side, a triangle and
 * the sign say which way; the ink stays the group's. Sorted by change. Client component.
 */
export function DeltaBar({ rows, ...props }: DeltaBarProps): JSX.Element {
  const { unit = "", groupLabel = "Group", noDataLabel = "No data" } = props;
  const plain = useNumberFormat(props.formatValue);
  const format = (n: number) => (n > 0 ? `+${plain(n)}` : n < 0 ? `−${plain(-n)}` : plain(0));
  const sorted = [...rows].sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity) || 0);
  const max = Math.max(...rows.map((r) => Math.abs(r.value ?? 0)), 0) || 1;
  const longest = Math.max(...rows.map((r) => (r.value === null ? 0 : format(r.value).length)), 0);
  return (
    <ChartFigure
      {...props}
      hasData={rows.length > 0}
      skeleton={32 * Math.max(rows.length, 3)}
      rows={sorted}
      getRowId={(r) => r.label}
      columns={[
        { id: "group", header: groupLabel, cell: (r) => r.label },
        { id: "value", header: unit, numeric: true, cell: (r) => (r.value === null ? noDataLabel : format(r.value)) },
      ]}
    >
      <ul className="rt-delta" style={{ "--_len": longest } as CSSProperties}>
        {sorted.map((r, i) => (
          <li key={r.label} data-side={r.value === null ? "none" : r.value > 0 ? "up" : r.value < 0 ? "down" : "same"}>
            <span className="rt-delta__name">{r.label}</span>
            <span className="rt-delta__end">
              {r.value === null ? (
                <NoData>{noDataLabel}</NoData>
              ) : (
                <>
                  {r.value ? <Ink slot={r.slot} screen={r.screen} data-rt-motion="grow-x" style={{ "--_r": Math.abs(r.value) / max, "--_order": i } as CSSProperties} /> : null}
                  <span className="rt-delta__value">
                    {r.value ? <Triangle up={r.value > 0} /> : null}
                    <span>{format(r.value)}</span>
                  </span>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </ChartFigure>
  );
}
