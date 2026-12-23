"use client";
import { type CSSProperties, type JSX, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNumberFormat } from "../internal/use-number-format";
import { ChartFigure, ChartKey, type DataChartProps } from "./chart-figure";
import { ScreenDefs, usePatternPrefix } from "./ink";
import type { LegendItem } from "./legend";
import { Legend } from "./legend";
import { NoData } from "./no-data";
import { RampKey, type RampSteps } from "./ramp-key";
import { screenFill } from "./screens";
import { usePlot } from "./use-plot";

export interface MapShape {
  id: string;
  /** The place's name. */
  label: string;
  /** The outline, as an SVG path in the map's `viewBox`. */
  path: string;
  /** The label of its group in `groups`. A shape with neither a group nor a step has no data. */
  group?: string;
  /** Its step on the ramp, 1 to 5. */
  step?: 1 | 2 | 3 | 4 | 5;
  /** A line more in the tooltip and the table. */
  detail?: string;
  /** Ranks it in the list a phone shows in place of the map. */
  value?: number;
}

/** A map's fills are groups or one ramp, never both (DESIGN.md 14.3). */
type MapFill =
  | { groups: readonly (LegendItem & { label: string })[]; ramp?: undefined; steps?: undefined }
  | { ramp: "margin" | "swing"; steps: RampSteps; groups?: undefined };

export type ShapeMapProps = DataChartProps &
  MapFill & {
    viewBox: string;
    /** In the order the arrow keys walk them. */
    shapes: readonly MapShape[];
    selectedId?: string;
    /** Makes shapes pickable: a click, Enter, or its button in the table. */
    onSelect?: (id: string) => void;
    /** What the ramp measures. Default: the title. */
    rampTitle?: string;
    /** The table's headers. Defaults "Place" and "Detail". */
    placeLabel?: string;
    detailLabel?: string;
  };

const PHONE_ROWS = 6;
const useIsoLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

/**
 * ShapeMap (DESIGN.md 14.8, board G8): a flat map of the shapes you pass; no geography ships with
 * it. Each takes its group's ink or a step of one ramp; no data is a dotted outline. One tab stop:
 * arrows walk the shapes. A narrow box shows a ranked list in its place. Client component.
 */
export function ShapeMap({ viewBox, shapes, groups, ramp, steps, selectedId, onSelect, rampTitle, placeLabel = "Place", detailLabel = "Detail", ...props }: ShapeMapProps): JSX.Element {
  const { title, noDataLabel = "No data", groupLabel = "Group" } = props;
  const format = useNumberFormat(props.formatValue);
  const prefix = usePatternPrefix();
  const svg = useRef<SVGSVGElement>(null);
  const plot = usePlot(shapes.length, onSelect && ((i) => onSelect(shapes[i]!.id)));
  const { active } = plot;

  const find = (s: MapShape) => groups?.find((g) => g.label === s.group);
  const word = (s: MapShape) => (ramp ? (s.step ? steps[s.step - 1]! : noDataLabel) : (find(s)?.label ?? noDataLabel));
  const say = (s: MapShape) => `${s.label}: ${word(s)}${s.detail ? `. ${s.detail}` : ""}`;

  // Hundreds of outlines: a pointer passing over them redraws only the active one.
  const layer = useMemo(
    () =>
      shapes.map((s, i) => {
        const g = groups?.find((x) => x.label === s.group);
        const fill = ramp ? s.step && `var(--rt-color-data-${ramp}-${s.step})` : g && screenFill(g.slot, g.screen, prefix);
        return <path key={s.id} data-i={i} className="rt-map__shape" d={s.path} data-empty={fill ? undefined : ""} style={fill ? { fill } : undefined} />;
      }),
    [shapes, groups, ramp, prefix],
  );

  // The tooltip sits at the middle of the active shape, which only the browser can measure.
  const [tip, setTip] = useState({ x: 50, y: 50 });
  useIsoLayoutEffect(() => {
    const path = active === null ? null : svg.current?.querySelector<SVGPathElement>(`[data-i="${active}"]`);
    const view = svg.current?.viewBox?.baseVal;
    if (!path?.getBBox || !view?.width) return;
    const box = path.getBBox();
    setTip({ x: ((box.x + box.width / 2 - view.x) / view.width) * 100, y: ((box.y + box.height / 2 - view.y) / view.height) * 100 });
  }, [active, shapes, viewBox]);

  const at = (target: EventTarget) => {
    const i = (target as Element).getAttribute?.("data-i");
    return i == null ? null : Number(i);
  };
  const selected = shapes.find((s) => s.id === selectedId);
  const ranked = [...shapes].sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, PHONE_ROWS);
  const missing = shapes.some((s) => (ramp ? !s.step : !find(s)));

  return (
    <ChartFigure
      {...props}
      hasData={shapes.length > 0}
      skeleton={320}
      rows={[...shapes]}
      getRowId={(s) => s.id}
      columns={[
        {
          id: "place",
          header: placeLabel,
          cell: (s) =>
            onSelect ? (
              <button type="button" className="rt-data__act" aria-pressed={s.id === selectedId} onClick={() => onSelect(s.id)}>
                {s.label}
              </button>
            ) : (
              s.label
            ),
        },
        { id: "group", header: ramp ? (rampTitle ?? title) : groupLabel, cell: word },
        ...(shapes.some((s) => s.detail) ? [{ id: "detail", header: detailLabel, cell: (s: MapShape) => s.detail ?? "" }] : []),
      ]}
    >
      <div
        {...plot.props}
        className="rt-map"
        aria-label={`${title}, ${shapes.length}`}
        data-pick={onSelect ? "" : undefined}
        onPointerOver={(e) => {
          const i = at(e.target);
          if (i !== null && e.pointerType !== "touch") plot.point(i);
        }}
        onClick={(e) => {
          const i = at(e.target);
          if (i === null) return;
          plot.point(i);
          onSelect?.(shapes[i]!.id);
        }}
      >
        <svg ref={svg} viewBox={viewBox} aria-hidden="true" focusable="false">
          <ScreenDefs items={groups ?? []} prefix={prefix} />
          {layer}
          {selected ? (
            <g className="rt-map__selected">
              <path d={selected.path} />
              <path d={selected.path} />
            </g>
          ) : null}
          {active === null ? null : <path className="rt-map__active" d={shapes[active]!.path} />}
        </svg>
        {active === null ? null : (
          <span className="rt-tooltip rt-data__tip" aria-hidden="true" data-side={tip.x > 50 ? "start" : "end"} style={{ "--_x": `${tip.x}%`, "--_y": `${tip.y}%` } as CSSProperties}>
            <b>{shapes[active]!.label}</b>
            <span>{word(shapes[active]!)}</span>
            {shapes[active]!.detail ? <span>{shapes[active]!.detail}</span> : null}
          </span>
        )}
        <span className="rt-visually-hidden" aria-live="polite">
          {plot.announced === null ? "" : say(shapes[plot.announced]!)}
        </span>
      </div>
      <ChartKey
        className="rt-map__ranked"
        items={ranked.map((s) => ({ label: s.label, slot: find(s)?.slot, screen: find(s)?.screen, step: ramp && s.step ? `var(--rt-color-data-${ramp}-${s.step})` : undefined, value: s.value === undefined ? word(s) : format(s.value) }))}
      />
      {ramp ? (
        <RampKey title={rampTitle ?? title} ramp={ramp} steps={steps} noDataLabel={missing ? noDataLabel : undefined} />
      ) : (
        <>
          <Legend items={groups} />
          {missing ? <NoData>{noDataLabel}</NoData> : null}
        </>
      )}
    </ChartFigure>
  );
}
