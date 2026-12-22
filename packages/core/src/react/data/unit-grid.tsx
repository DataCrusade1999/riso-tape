"use client";
import { type CSSProperties, type JSX, useMemo } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, ChartKey, type DataChartProps, type DataMarker, type DataSegment, sum } from "./chart-figure";
import { hemicycle } from "./geometry";
import { ScreenDefs, usePatternPrefix } from "./ink";
import { dotInk, screenFill } from "./screens";

export interface UnitGridProps extends DataChartProps {
  /** In the order they fill, from the left. Values are whole numbers: one mark each. */
  groups: readonly DataSegment[];
  /** "hemicycle" (default): dots in half rings. "waffle": squares, ten to a row. */
  shape?: "hemicycle" | "waffle";
  /** The whole. What the groups leave is drawn dotted. Default: their sum. */
  total?: number;
  /** A dashed line after this many marks, in a hemicycle: a majority. */
  marker?: DataMarker;
  /** Default "Not in yet". */
  restLabel?: string;
}

const CELL = 20;

/**
 * UnitGrid (DESIGN.md 14.8, board G6): one mark for each seat, or for each 1%. In a hemicycle the
 * marks are too small for a screen, so a sub-group is a ring of its family's ink and Other is grey.
 * Client component.
 */
export function UnitGrid({ groups, shape = "hemicycle", total, marker, restLabel = "Not in yet", ...props }: UnitGridProps): JSX.Element {
  const { title, unit = "", groupLabel = "Group" } = props;
  const format = useNumberFormat(props.formatValue);
  const prefix = usePatternPrefix();
  const counted = sum(groups);
  const whole = Math.max(total ?? 0, counted);
  const dots = shape === "hemicycle";
  const h = useMemo(() => (dots ? hemicycle(whole) : null), [dots, whole]);
  const width = h ? h.width : CELL * 10;
  const height = h ? h.height : CELL * Math.ceil(whole / 10);
  const owner = groups.flatMap((g) => Array.from({ length: g.value }, () => g));
  const rows: { label: string; value: number }[] = [...groups];
  if (whole > counted) rows.push({ label: restLabel, value: whole - counted });
  const angle = h && marker ? h.boundary(marker.value) : 0;
  const ray = (r: number) => ({ x: h!.cx + r * Math.cos(angle), y: h!.cy - r * Math.sin(angle) });

  return (
    <ChartFigure
      {...props}
      hasData={whole > 0}
      skeleton={240}
      rows={rows}
      getRowId={(g) => g.label}
      columns={[
        { id: "group", header: groupLabel, cell: (g) => g.label },
        { id: "value", header: unit, numeric: true, cell: (g) => format(g.value) },
      ]}
    >
      <div className="rt-units" data-shape={shape}>
        <svg
          className="rt-units__plot"
          viewBox={h ? `0 -24 ${width} ${height + 24}` : `0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title}: ${rows.map((g) => `${g.label} ${format(g.value)}`).join(", ")}, of ${format(whole)} ${unit}`}
        >
          {dots ? null : <ScreenDefs items={groups} prefix={prefix} />}
          {Array.from({ length: whole }, (_, i) => {
            const g = owner[i];
            const ring = dots && g?.screen !== undefined;
            const mark = {
              className: "rt-units__mark",
              "data-rest": g ? undefined : "",
              "data-ring": ring ? "" : undefined,
              "data-rt-motion": "fill",
              style: { ...(g ? (dots ? dotInk(g.slot, g.screen) : { fill: screenFill(g.slot, g.screen, prefix), stroke: g.slot === "other" ? "var(--rt-color-border-strong)" : undefined }) : {}), "--_at": whole > 1 ? i / (whole - 1) : 0 } as CSSProperties,
            };
            if (!h) return <rect key={i} {...mark} x={(i % 10) * CELL + 1} y={Math.floor(i / 10) * CELL + 1} width={CELL - 2} height={CELL - 2} rx={1} />;
            const stroke = h.size * 0.2;
            return <circle key={i} {...mark} cx={h.units[i]!.x} cy={h.units[i]!.y} r={ring || !g ? (h.size - stroke) / 2 : h.size / 2} strokeWidth={ring || !g ? stroke : undefined} />;
          })}
          {h && marker ? (
            <line className="rt-units__marker" x1={ray(h.inner - 12).x} y1={ray(h.inner - 12).y} x2={ray(h.outer + 12).x} y2={ray(h.outer + 12).y} />
          ) : null}
          {h ? (
            <text className="rt-units__total" x={h.cx} y={h.cy} textAnchor="middle">
              {format(whole)}
            </text>
          ) : null}
        </svg>
        <ChartKey
          mark={dots ? "dot" : "square"}
          items={groups.map((g) => ({ ...g, value: format(g.value) }))}
          marker={dots && marker ? `${marker.label}, ${format(marker.value)}` : undefined}
        />
      </div>
    </ChartFigure>
  );
}
