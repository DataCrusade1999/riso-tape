"use client";
import { type JSX, type ReactNode, useEffect, useRef } from "react";
import { SegmentedControl } from "../control/segmented-control";
import { Disclosure } from "../disclosure/disclosure";

/** What every chart takes for its table (board B32, #390). */
export interface ChartTableProps {
  /**
   * How the reader gets the chart's table. "link" (default): underlined words that open it under the
   * chart. "button": the same, louder. "switch": Chart or Table, one in the other's place.
   */
  tableControl?: "link" | "button" | "switch";
  /** The words that open the table. Default "Show as table", or "Table" on a switch. */
  tableLabel?: string;
  /** A switch's other option. Default "Chart". */
  chartLabel?: string;
  /** The name of a switch, for screen readers. Default "View". */
  viewLabel?: string;
}

/** The control for a chart's table, and the table under it. On a switch the caller puts the table in the chart's place. Internal. */
export function ChartTable({
  tableControl = "link",
  tableLabel = tableControl === "switch" ? "Table" : "Show as table",
  chartLabel = "Chart",
  viewLabel = "View",
  open,
  onOpenChange,
  children,
}: ChartTableProps & { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }): JSX.Element {
  const ref = useRef<HTMLDetailsElement>(null);
  // Opened before React started: its toggle came too early to be heard.
  useEffect(() => {
    if (ref.current?.open) onOpenChange(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);
  if (tableControl !== "switch")
    return (
      <Disclosure ref={ref} open={open} look={tableControl} summary={tableLabel} onToggle={(e) => onOpenChange(e.currentTarget.open)}>
        {children}
      </Disclosure>
    );
  const options = [
    { value: "chart", label: chartLabel },
    { value: "table", label: tableLabel },
  ];
  return <SegmentedControl label={viewLabel} labelHidden options={options} value={open ? "table" : "chart"} onValueChange={(v) => onOpenChange(v === "table")} />;
}
