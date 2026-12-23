"use client";
import type { CSSProperties, JSX, PointerEvent } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, type DataChartProps, type DataMarker } from "./chart-figure";
import { labelTicks, niceTicks, spread } from "./geometry";
import { Legend } from "./legend";
import { type DataSlot, screenFill } from "./screens";
import { usePlot } from "./use-plot";

export interface TimeSeriesLine {
  label: string;
  /** A group's slot, or "plain" and "plain-2" for a chart that is not about groups. */
  slot: DataSlot | "plain" | "plain-2";
}

export interface TimeSeriesPoint {
  /** "2011". */
  label: string;
  /** Its place in time (a year, a timestamp). Default: evenly spaced. */
  at?: number;
  /** One for each line, in order, zero or more. null breaks the line: it is never zero. */
  values: readonly (number | null)[];
}

export interface TimeSeriesProps extends DataChartProps {
  series: readonly TimeSeriesLine[];
  /** Oldest first. */
  points: readonly TimeSeriesPoint[];
  /** A dashed line at a value: a majority. */
  marker?: DataMarker;
  /** The table's first header. Default "When". */
  groupLabel?: string;
}

/**
 * TimeSeries (DESIGN.md 14.8, board G6): a line for each group on one axis, labelled at its end. The
 * crosshair snaps to a point and the tooltip names every line. One tab stop: arrows reach every
 * point. For reports that keep arriving, use LiveChart. Client component.
 */
export function TimeSeries({ series, points, marker, ...props }: TimeSeriesProps): JSX.Element {
  const { title, unit = "", noDataLabel = "No data", groupLabel = "When" } = props;
  const format = useNumberFormat(props.formatValue);
  const ticks = niceTicks(Math.max(marker?.value ?? 0, ...points.flatMap((p) => p.values.map((v) => v ?? 0))));
  const top = ticks[ticks.length - 1]!;
  const y = (v: number) => (v / top) * 100;
  const place = points.map((p, i) => p.at ?? i);
  const first = place[0] ?? 0;
  const span = (place[place.length - 1] ?? 0) - first;
  const x = place.map((p) => (span ? ((p - first) / span) * 100 : 50));
  const plot = usePlot(points.length);
  const say = (i: number) =>
    `${points[i]!.label}: ${series.map((s, k) => `${s.label} ${points[i]!.values[k] == null ? noDataLabel.toLowerCase() : `${format(points[i]!.values[k]!)} ${unit}`}`).join(", ")}`;

  const path = (k: number) => {
    let d = "";
    let pen = false;
    points.forEach((p, i) => {
      const v = p.values[k];
      if (v == null) pen = false;
      else {
        d += `${pen ? "L" : "M"}${x[i]} ${100 - y(v)}`;
        pen = true;
      }
    });
    return d;
  };

  const ends = series.flatMap((s, k) => {
    const last = points.findLast((p) => p.values[k] != null)?.values[k];
    return last == null ? [] : [{ label: s.label, value: last }];
  });
  const endAt = spread(ends.map((e) => 100 - y(e.value)), 9);

  const snap = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * 100;
    plot.point(x.reduce((best, v, i) => (Math.abs(v - at) < Math.abs(x[best]! - at) ? i : best), 0));
  };
  const i = plot.active;
  const phoneTicks = labelTicks(x, 24);

  return (
    <ChartFigure
      {...props}
      hasData={points.length > 0 && series.length > 0}
      skeleton={260}
      rows={[...points]}
      getRowId={(p) => `${p.at ?? ""}${p.label}`}
      columns={[
        { id: "point", header: groupLabel, cell: (p) => p.label },
        ...series.map((s, k) => ({
          id: `line-${k}`,
          header: s.label,
          numeric: true,
          cell: (p: TimeSeriesPoint) => (p.values[k] == null ? noDataLabel : format(p.values[k])),
        })),
      ]}
    >
      <div className="rt-time">
        <div className="rt-time__y" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ insetBlockStart: `${100 - y(t)}%` }}>
              {format(t)}
            </span>
          ))}
        </div>
        <div
          {...plot.props}
          className="rt-time__plot"
          aria-label={`${title}: ${ends.map((e) => `${e.label} ${format(e.value)} ${unit}`).join(", ")}`}
          onPointerMove={(e) => {
            if (e.pointerType !== "touch") snap(e);
          }}
          onPointerDown={snap}
        >
          {ticks.map((t) => (
            <span key={t} className="rt-time__grid" style={{ insetBlockEnd: `${y(t)}%` }} />
          ))}
          {marker ? (
            <span className="rt-time__marker" style={{ insetBlockEnd: `${y(marker.value)}%` }}>
              {marker.label}, {format(marker.value)}
            </span>
          ) : null}
          {i === null ? null : <span className="rt-time__cross" style={{ insetInlineStart: `${x[i]}%` }} />}
          <div className="rt-time__lines" aria-hidden="true" data-rt-motion="draw">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
              {series.map((s, k) => (
                <path key={s.label} className="rt-time__line" d={path(k)} style={{ stroke: screenFill(s.slot) }} />
              ))}
            </svg>
            {series.map((s, k) =>
              points.map((p, n) =>
                p.values[k] == null ? null : (
                  <span
                    key={`${s.label}-${n}`}
                    className="rt-time__dot"
                    data-active={i === n ? "" : undefined}
                    style={{ insetInlineStart: `${x[n]}%`, insetBlockEnd: `${y(p.values[k])}%`, backgroundColor: screenFill(s.slot) } as CSSProperties}
                  />
                ),
              ),
            )}
          </div>
          {i === null ? null : (
            <span className="rt-tooltip rt-data__tip" aria-hidden="true" data-side={x[i]! > 50 ? "start" : "end"} style={{ "--_x": `${x[i]}%` } as CSSProperties}>
              <b>{points[i]!.label}</b>
              {series.map((s, k) => (
                <span key={s.label}>
                  {s.label} {points[i]!.values[k] == null ? noDataLabel.toLowerCase() : format(points[i]!.values[k]!)}
                </span>
              ))}
            </span>
          )}
          <span className="rt-visually-hidden" aria-live="polite">
            {plot.announced === null ? "" : say(plot.announced)}
          </span>
        </div>
        <div className="rt-time__ends" aria-hidden="true">
          {ends.map((e, k) => (
            <span key={e.label} className="rt-time__end" style={{ insetBlockStart: `${endAt[k]}%` }}>
              {e.label} {format(e.value)}
            </span>
          ))}
        </div>
        <div className="rt-time__x" aria-hidden="true">
          {labelTicks(x, 12).map((n) => (
            <span key={n} data-wide={phoneTicks.includes(n) ? undefined : ""} style={{ insetInlineStart: `${x[n]}%` }}>
              {points[n]!.label}
            </span>
          ))}
        </div>
      </div>
      <Legend items={series} />
    </ChartFigure>
  );
}
