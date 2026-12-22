"use client";
import type { CSSProperties, JSX } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, ChartKey, type DataChartProps, type DataMarker, type DataSegment, percent, sum } from "./chart-figure";
import { Ink } from "./ink";
import type { DataInk, DataScreen } from "./screens";
import { usePlot } from "./use-plot";

export interface ShareBarSegment extends DataSegment {
  /** The side it counts for: neighbours on one side share a bracket and its total. */
  side?: string;
}

export interface ShareBarProps extends DataChartProps {
  /** In the order they are drawn. Past eight groups, fold the rest into one with slot "other". */
  segments: readonly ShareBarSegment[];
  /** The whole. What the segments leave is drawn as not in yet. Default: their sum. */
  total?: number;
  /** A line at a value: a majority. */
  marker?: DataMarker;
  /** Default "Not in yet". */
  restLabel?: string;
  /** The table's last header. Default "Share". */
  shareLabel?: string;
}

/** Blocks at least this wide carry their number and name under them. */
const LABEL_AT = 0.08;

/**
 * ShareBar (DESIGN.md 14.8, board G6): the parts of a whole in one bar, with a line for a majority,
 * brackets for the sides, labels under the big blocks and a key for the rest. In a narrow box the
 * labels move into a list. One tab stop: arrows read each block. Client component.
 */
export function ShareBar({ segments, total, marker, restLabel = "Not in yet", shareLabel = "Share", ...props }: ShareBarProps): JSX.Element {
  const { title, unit = "", groupLabel = "Group" } = props;
  const format = useNumberFormat(props.formatValue);
  const counted = sum(segments);
  const whole = Math.max(total ?? 0, counted);
  const parts: { label: string; value: number; slot?: DataInk; screen?: DataScreen }[] = [...segments];
  if (whole > counted) parts.push({ label: restLabel, value: whole - counted });
  const share = (n: number) => (whole > 0 ? (n / whole) * 100 : 0);
  const plot = usePlot(parts.length);
  const say = (i: number) => `${parts[i]!.label}: ${format(parts[i]!.value)} ${unit}, ${percent(parts[i]!.value, whole)}`;

  const sides: { name?: string; value: number }[] = [];
  for (const s of segments) {
    const last = sides.at(-1);
    if (last && last.name === s.side) last.value += s.value;
    else sides.push({ name: s.side, value: s.value });
  }
  const named = sides.filter((s) => s.name);
  const before = plot.active === null ? 0 : sum(parts.slice(0, plot.active));
  const middle = plot.active === null ? 0 : share(before + parts[plot.active]!.value / 2);

  return (
    <ChartFigure
      {...props}
      hasData={counted > 0 || (total ?? 0) > 0}
      skeleton={40}
      rows={parts}
      getRowId={(p) => p.label}
      columns={[
        { id: "group", header: groupLabel, cell: (p) => p.label },
        { id: "value", header: unit, numeric: true, cell: (p) => format(p.value) },
        { id: "share", header: shareLabel, numeric: true, cell: (p) => percent(p.value, whole) },
      ]}
    >
      <div className="rt-share">
        {named.length ? (
          <div className="rt-share__sides" aria-hidden="true">
            {sides.map((s, i) => (
              <div key={i} className="rt-share__side" data-named={s.name ? "" : undefined} style={{ flexGrow: share(s.value) }}>
                {s.name ? (
                  <span>
                    {s.name} <b>{format(s.value)}</b>
                  </span>
                ) : null}
              </div>
            ))}
            {whole > counted ? <div className="rt-share__side" style={{ flexGrow: share(whole - counted) }} /> : null}
          </div>
        ) : null}
        <div
          {...plot.props}
          className="rt-share__plot"
          aria-label={`${title}: ${named.length ? `${named.map((s) => `${s.name} ${format(s.value)}`).join(", ")}, of ` : ""}${format(whole)} ${unit}`}
        >
          <div className="rt-share__bar" aria-hidden="true">
            {parts.map((p, i) => (
              <div
                key={p.label}
                className="rt-share__part"
                data-active={plot.active === i ? "" : undefined}
                style={{ flexGrow: share(p.value) }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "touch") plot.point(i);
                }}
                onClick={() => plot.point(i)}
              >
                {p.slot === undefined ? (
                  <span className="rt-share__rest">{format(p.value)}</span>
                ) : (
                  <Ink slot={p.slot} screen={p.screen} data-rt-motion="grow-x" style={{ "--_order": i } as CSSProperties} />
                )}
                {p.slot !== undefined && share(p.value) >= LABEL_AT * 100 ? (
                  <span className="rt-share__label">
                    <b>{format(p.value)}</b>
                    {p.label}
                  </span>
                ) : null}
              </div>
            ))}
            {marker && whole > 0 ? <span className="rt-share__marker" style={{ insetInlineStart: `${share(marker.value)}%` }} /> : null}
          </div>
          {plot.active === null ? null : (
            <span className="rt-tooltip rt-share__tip" aria-hidden="true" style={{ insetInlineStart: `${middle}%`, translate: `-${middle}% 0` }}>
              {say(plot.active)}
            </span>
          )}
          <span className="rt-visually-hidden" aria-live="polite">
            {plot.announced === null ? "" : say(plot.announced)}
          </span>
        </div>
        <ChartKey
          items={segments.map((s) => ({ ...s, value: format(s.value) }))}
          marker={marker ? `${marker.label}, ${format(marker.value)}` : undefined}
        />
      </div>
    </ChartFigure>
  );
}
