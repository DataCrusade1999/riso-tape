// The data charts (DESIGN.md 14.8, boards G6 and G8). Every name, number and shape here is made up:
// the boards' real-world data stays on the private canvas.
import {
  CompareBar,
  DeltaBar,
  type MapShape,
  Panel,
  RampKey,
  type RampSteps,
  ShapeMap,
  ShareBar,
  type ShareBarSegment,
  SmallMultiples,
  SourceLine,
  TimeSeries,
  UnitGrid,
} from "@datacrusade1999/riso-tape/react";
import { type JSX, type ReactNode, useState } from "react";
import preview from "../.storybook/preview";

const KITES = { label: "Kites", slot: 1 } as const;
const ALLIES = { label: "Kite allies", slot: 1, screen: "hatch" } as const;
const HERONS = { label: "Herons", slot: 2 } as const;
const FRIENDS = { label: "Heron friends", slot: 2, screen: "hatch-back" } as const;
const OTTERS = { label: "Otters", slot: 3 } as const;
const FERNS = { label: "Ferns", slot: 4 } as const;
const LARKS = { label: "Larks", slot: 5 } as const;
const PLUMS = { label: "Plums", slot: 6 } as const;
const OTHERS = { label: "Others", slot: "other" } as const;

const SEATS: ShareBarSegment[] = [
  { ...KITES, value: 74, side: "Harbour" },
  { ...LARKS, value: 6, side: "Harbour" },
  { ...ALLIES, value: 14, side: "Harbour" },
  { ...OTHERS, value: 7 },
  { ...FRIENDS, value: 16, side: "Valley" },
  { ...PLUMS, value: 7, side: "Valley" },
  { ...FERNS, value: 10, side: "Valley" },
  { ...OTTERS, value: 16, side: "Valley" },
  { ...HERONS, value: 30, side: "Valley" },
];
const MAJORITY = { value: 91, label: "Majority" };
const source = <SourceLine source="Made-up numbers for this page" updated="1 March" version="3" />;

const MARGIN: RampSteps = ["Under 1%", "1 to 5%", "5 to 10%", "10 to 20%", "Over 20%"];
const SWING: RampSteps = ["Lost by over 10%", "Lost by 2 to 10%", "Within 2%", "Won by 2 to 10%", "Won by over 10%"];

const SHAPES: MapShape[] = [
  { id: "north", label: "Northmoor", path: "M40 10 150 4l30 46-60 34-86-18z", group: "Kites", value: 44, detail: "Kites 29, Herons 15", step: 4 },
  { id: "coast", label: "Saltcoast", path: "M184 50 254 22l58 40-20 62-82 10-84-50z", group: "Herons", value: 37, detail: "Herons 22, Kites 15", step: 2 },
  { id: "middle", label: "Midvale", path: "M32 70l86 18 84 50-24 58-110 6-52-60z", group: "Kites", value: 36, detail: "Kites 19, Otters 17", step: 1 },
  { id: "south", label: "Southfen", path: "M66 206l112-6 26 60-64 32-82-24z", group: "Otters", value: 25, detail: "Otters 14, Kites 11", step: 3 },
  { id: "east", label: "Eastry", path: "M208 138l84-10 24 64-40 66-68 0-26-60z", group: "Kite allies", value: 20, detail: "Kite allies 14, Herons 6", step: 5 },
  { id: "isle", label: "The Isle", path: "M324 210l28-8 14 32-24 22-24-14z", value: 12 },
];

const YEARS: [string, number, number | null, number | null][] = [
  ["1990", 1990, 88, 40],
  ["1994", 1994, 71, 58],
  ["1999", 1999, 52, 66],
  ["2001", 2001, null, 71],
  ["2006", 2006, 63, 49],
  ["2011", 2011, 36, 84],
  ["2016", 2016, 30, 74],
];

const card = { minInlineSize: 0 };
const Board = ({ children }: { children: ReactNode }): JSX.Element => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 24, alignItems: "start" }}>{children}</div>
);

const Share = (): JSX.Element => <ShareBar title="Seats in the assembly" unit="seats" segments={SEATS} marker={MAJORITY} note={source} />;
const Compare = (): JSX.Element => (
  <CompareBar
    title="Seats, two elections"
    unit="seats"
    beforeLabel="2011"
    afterLabel="2016"
    noDataLabel="Did not stand"
    rows={[
      { ...KITES, before: 84, after: 74 },
      { ...HERONS, before: 36, after: 30 },
      { ...ALLIES, before: 4, after: 14 },
      { ...LARKS, before: null, after: 6 },
      { ...OTHERS, before: 11, after: 7 },
    ]}
  />
);
const Delta = (): JSX.Element => (
  <DeltaBar
    title="Seats gained or lost"
    unit="seats"
    note="Sorted by change."
    rows={[
      { ...KITES, value: -10 },
      { ...HERONS, value: -6 },
      { ...ALLIES, value: 10 },
      { ...FERNS, value: 0 },
      { ...OTTERS, value: 12 },
      { ...OTHERS, value: -4 },
      { ...LARKS, value: null },
    ]}
  />
);
const Hemicycle = (): JSX.Element => <UnitGrid title="The house" unit="seats" groups={SEATS} marker={MAJORITY} note="A ring is an ally." />;
const Waffle = (): JSX.Element => (
  <UnitGrid
    title="Share of the vote"
    unit="percent"
    shape="waffle"
    total={100}
    restLabel="Not counted yet"
    groups={[{ ...KITES, value: 38 }, { ...ALLIES, value: 7 }, { ...HERONS, value: 22 }, { ...OTTERS, value: 14 }, { ...OTHERS, value: 11 }]}
    note="Each square is 1%."
  />
);
const Multiples = (): JSX.Element => (
  <SmallMultiples
    title="Seats by region"
    unit="seats"
    groupLabel="Region"
    noDataLabel="None"
    rows={[
      { label: "Northmoor", detail: "44 seats", segments: [{ ...KITES, value: 29 }, { ...HERONS, value: 15 }] },
      { label: "Saltcoast", detail: "37 seats", segments: [{ ...KITES, value: 15 }, { ...HERONS, value: 22 }] },
      { label: "Midvale", detail: "36 seats", segments: [{ ...KITES, value: 19 }, { ...OTTERS, value: 17 }] },
      { label: "Eastry", detail: "20 seats", segments: [{ ...ALLIES, value: 14 }, { ...HERONS, value: 6 }] },
    ]}
  />
);
const Series = (): JSX.Element => (
  <TimeSeries
    title="Seats since 1990"
    unit="seats"
    groupLabel="Election"
    noDataLabel="Did not stand"
    series={[HERONS, KITES]}
    points={YEARS.map(([label, at, ...values]) => ({ label, at, values }))}
    marker={MAJORITY}
  />
);
const PlainSeries = (): JSX.Element => (
  <TimeSeries
    title="Turnout"
    unit="percent"
    groupLabel="Election"
    series={[{ label: "Turnout", slot: "plain" }, { label: "Post", slot: "plain-2" }]}
    points={YEARS.map(([label, at], i) => ({ label, at, values: [58 + ((i * 7) % 13), 6 + i * 3] }))}
  />
);

function GroupMap({ start }: { start?: string }): JSX.Element {
  const [selected, setSelected] = useState(start);
  return (
    <ShapeMap
      title="Who won each region"
      viewBox="0 0 380 300"
      shapes={SHAPES}
      groups={[KITES, ALLIES, HERONS, OTTERS]}
      noDataLabel="Not counted"
      placeLabel="Region"
      detailLabel="Seats"
      selectedId={selected}
      onSelect={setSelected}
      note={source}
    />
  );
}
const RampMap = (): JSX.Element => (
  <ShapeMap title="Winning margin" viewBox="0 0 380 300" shapes={SHAPES} ramp="margin" steps={MARGIN} noDataLabel="Not counted" placeLabel="Region" detailLabel="Seats" />
);

function Everything(): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Panel style={card}>
        <Share />
      </Panel>
      <Board>
        {[<Compare key="c" />, <Delta key="d" />, <Hemicycle key="h" />, <Waffle key="w" />, <Multiples key="m" />, <Series key="s" />, <GroupMap key="g" start="middle" />, <RampMap key="r" />].map((chart) => (
          <Panel key={chart.key} style={card}>
            {chart}
          </Panel>
        ))}
        <Panel style={card}>
          <RampKey title="Winning margin" ramp="margin" steps={MARGIN} />
          <br />
          <RampKey title="Swing" ramp="swing" steps={SWING} noDataLabel="Not counted" />
        </Panel>
      </Board>
    </div>
  );
}

const meta = preview.meta({ title: "Data/Charts", component: ShareBar, parameters: { layout: "padded" } });

/** One of each, in the page's theme. */
export const All = meta.story({ render: () => <Everything /> });

/** The home of these charts: Gazette on lilac. */
export const Gazette = meta.story({ globals: { theme: "gazette" }, render: () => <Everything /> });

/** The parts of a whole: sides with their totals, a majority line, labels, and a key for the rest. */
export const ShareOfAWhole = meta.story({ render: () => <Share /> });

/** Counting: what is not in yet is a dotted block, never empty paper. */
export const Counting = meta.story({
  render: () => <ShareBar title="Seats so far" unit="seats" total={180} marker={MAJORITY} segments={[{ ...KITES, value: 52 }, { ...ALLIES, value: 8 }, { ...HERONS, value: 21 }, { ...OTTERS, value: 9 }]} />,
});

export const TwoSets = meta.story({ render: () => <Compare /> });
export const Changes = meta.story({ render: () => <Delta /> });

/** Long numbers take their room from every bar alike, so the bars keep to one scale. */
export const LongNumbers = meta.story({
  render: () => (
    <Board>
      <CompareBar title="Votes, two elections" unit="votes" beforeLabel="2011" afterLabel="2016" rows={[{ ...KITES, before: 12_400_000, after: 6_200_000 }, { ...HERONS, before: 3_100_000, after: 9_300_000 }]} />
      <DeltaBar title="Votes gained or lost" unit="votes" rows={[{ ...KITES, value: 12_400_000 }, { ...HERONS, value: 6_200_000 }, { ...LARKS, value: -9_300_000 }]} />
      <div style={{ inlineSize: 320, maxInlineSize: "100%" }}>
        <DeltaBar title="Money, in a narrow card" unit="rupees" formatValue={(n) => `Rs ${n.toLocaleString("en-IN")}`} rows={[{ ...KITES, value: 12_40_00_000 }, { ...HERONS, value: 6_20_00_000 }, { ...LARKS, value: -9_30_00_000 }, { ...OTTERS, value: 9_00_000 }]} />
      </div>
    </Board>
  ),
});
export const House = meta.story({ render: () => <Hemicycle /> });
export const WaffleGrid = meta.story({ render: () => <Waffle /> });
export const ManySmall = meta.story({ render: () => <Multiples /> });
export const OverTime = meta.story({ render: () => <Series /> });

/** A chart that is not about groups prints in the theme's own two chart inks. */
export const NotAboutGroups = meta.story({ render: () => <PlainSeries /> });
export const Map = meta.story({ render: () => <GroupMap /> });
export const MapWithARamp = meta.story({ render: () => <RampMap /> });

/** Loading keeps the chart's height, no data says so in words, and an error keeps the last chart. */
export const States = meta.story({
  render: () => (
    <Board>
      <Panel style={card}>
        <ShareBar title="Loading" status="loading" segments={[]} />
      </Panel>
      <Panel style={card}>
        <ShareBar title="No data" status="empty" emptyLabel="Not counted yet" segments={[]} />
      </Panel>
      <Panel style={card}>
        <ShareBar title="Error" status="error" errorLabel="The results didn't load." onRetry={() => {}} segments={[]} />
      </Panel>
      <Panel style={card}>
        <ShareBar title="Error with the last count" unit="seats" status="error" errorLabel="The results didn't load." onRetry={() => {}} segments={SEATS} />
      </Panel>
    </Board>
  ),
});
