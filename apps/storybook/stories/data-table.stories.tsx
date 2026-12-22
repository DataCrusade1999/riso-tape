import { Button, CellBar, type Column, DataTable, NoData, Panel, SourceLine, type TableSort } from "@datacrusade1999/riso-tape/react";
import { useState } from "react";
import preview from "../.storybook/preview";

interface Loop {
  id: string;
  name: string;
  host: string;
  runs: number;
  status: string;
  owner: string;
}

const ROWS: Loop[] = [
  { id: "a", name: "loop-prod", host: "prod.example.com", runs: 1204, status: "Live", owner: "Ops" },
  { id: "b", name: "loop-stage", host: "stage.example.com", runs: 88, status: "Paused", owner: "QA" },
  { id: "c", name: "loop-nightly", host: "ci.example.com", runs: 31, status: "Down", owner: "Build" },
  { id: "d", name: "loop-canary", host: "canary.example.com", runs: 412, status: "Live", owner: "Ops" },
];

const COLUMNS: Column<Loop>[] = [
  { id: "name", header: "Name", cell: (r) => r.name, sortable: true, skeletonWidth: "70%" },
  { id: "host", header: "Host", cell: (r) => r.host, mono: true },
  { id: "runs", header: "Runs", cell: (r) => r.runs.toLocaleString("en-GB"), numeric: true, sortable: true, skeletonWidth: 48 },
  { id: "status", header: "Status", cell: (r) => r.status },
  { id: "owner", header: "Owner", cell: (r) => r.owner, priority: "low" },
];

function Sorted({ variant, phoneSort }: { variant?: "plain" | "inked"; phoneSort?: "list" | "split" | "chips" }) {
  const [sort, setSort] = useState<TableSort>({ columnId: "runs", direction: "descending" });
  const rows = [...ROWS].sort((a, b) => {
    const k = sort.columnId as "name" | "runs";
    const d = a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0;
    return sort.direction === "ascending" ? d : -d;
  });
  return <DataTable caption="Loops" columns={COLUMNS} rows={rows} getRowId={(r) => r.id} sort={sort} onSortChange={setSort} selectedIds={new Set(["c"])} variant={variant} phoneSort={phoneSort} titleColumnId="name" />;
}

const meta = preview.meta({ title: "Components/DataTable", parameters: { layout: "padded" } });

/** Sortable (Name and Runs), one selected row. Below 600px: stacked records. */
export const Default = meta.story({ render: () => <Sorted /> });
/** On a phone, `phoneSort="split"`: the column in a picker, the direction on a button. */
export const PhoneSortSplit = meta.story({ render: () => <Sorted phoneSort="split" /> });
/** On a phone, `phoneSort="chips"`: a chip for each column. */
export const PhoneSortChips = meta.story({ render: () => <Sorted phoneSort="chips" /> });
export const Inked = meta.story({ render: () => <Sorted variant="inked" /> });
export const Loading = meta.story({ render: () => <DataTable caption="Loops" columns={COLUMNS} rows={[]} getRowId={(r) => r.id} state="loading" /> });
export const ErrorRow = meta.story({
  render: () => <DataTable caption="Loops" columns={COLUMNS} rows={[]} getRowId={(r) => r.id} state="error" error={{ message: "We couldn't load the loops.", onRetry: () => {} }} />,
});
export const Empty = meta.story({
  render: () => (
    <DataTable caption="Loops" columns={COLUMNS} rows={[]} getRowId={(r) => r.id} state="empty" empty={{ title: "No loops yet", body: "Loops you start show here.", action: <Button variant="primary">Start a loop</Button> }} />
  ),
});
/** stack={false}: the table scrolls in a focusable region with a sticky first column. */
export const Scroll = meta.story({ render: () => <DataTable caption="Loops" columns={COLUMNS} rows={ROWS} getRowId={(r) => r.id} stack={false} /> });
export const Bands = meta.story({ globals: { theme: "bands" }, render: () => <Sorted variant="inked" /> });

interface Seat {
  seat: string;
  region: string;
  winner: string;
  group: string;
  margin: number | null;
}

// Made-up places, people and numbers.
const SEATS: Seat[] = [
  { seat: "Alder Bank", region: "Northmoor", winner: "R. Pell", group: "Kites", margin: 248600 },
  { seat: "Brack Quay", region: "Saltcoast", winner: "M. Osei", group: "Herons", margin: 183250 },
  { seat: "Cold Mill", region: "Midvale", winner: "T. Lund", group: "Kites", margin: 96400 },
  { seat: "Dunlin", region: "Saltcoast", winner: "J. Amari", group: "Otters", margin: 31700 },
  { seat: "Eel Pie", region: "Southfen", winner: "S. Brook", group: "Herons", margin: 5290 },
  { seat: "Fallow", region: "Eastry", winner: "K. Dass", group: "Kites", margin: null },
];
const indian = new Intl.NumberFormat("en-IN").format;
const MAX = Math.max(...SEATS.map((s) => s.margin ?? 0));

const SEAT_COLUMNS: Column<Seat>[] = [
  { id: "seat", header: "Constituency", cell: (r) => r.seat, group: "Seat", total: "All 6 seats", sortable: true },
  { id: "region", header: "Region", cell: (r) => r.region, group: "Seat" },
  { id: "winner", header: "Winner", cell: (r) => r.winner, group: "Result" },
  { id: "group", header: "Group", cell: (r) => r.group, group: "Result" },
  {
    id: "margin",
    header: "Margin, votes",
    group: "Result",
    numeric: true,
    sortable: true,
    // A missing number says why; it is never 0.
    cell: (r) =>
      r.margin === null ? (
        <NoData>Count stopped</NoData>
      ) : (
        <CellBar value={r.margin} max={MAX}>
          {indian(r.margin)}
        </CellBar>
      ),
    total: "Median 96,400",
  },
];

function ResearchTable(props: { stack?: boolean; maxHeight?: number; variant?: "plain" | "inked" }) {
  const [sort, setSort] = useState<TableSort>({ columnId: "margin", direction: "descending" });
  const by = (r: Seat) => (sort.columnId === "seat" ? r.seat : (r.margin ?? -1));
  const rows = [...SEATS].sort((a, b) => (by(a) < by(b) ? -1 : 1) * (sort.direction === "ascending" ? 1 : -1));
  return (
    <Panel>
      <DataTable
        caption="Seats by margin"
        columns={SEAT_COLUMNS}
        rows={rows}
        getRowId={(r) => r.seat}
        sort={sort}
        onSortChange={setSort}
        stickyHeader
        actions={
          <>
            <Button variant="secondary">Download CSV</Button>
            <Button variant="ghost">Cite</Button>
          </>
        }
        {...props}
      />
      <SourceLine source="Made-up numbers for this page" updated="1 March" version="3" style={{ marginBlockStart: 16 }} />
    </Panel>
  );
}

/** Grouped columns, a header that stays, a bar in a cell, totals, and slots for Download and Cite (board G7). */
export const Research = meta.story({ render: () => <ResearchTable /> });

/** The same in a box: the rows scroll under the header, and the first column stays too. */
export const ResearchInABox = meta.story({ render: () => <ResearchTable stack={false} maxHeight={300} /> });

/** Under an inked head, the groups' row is inked too. */
export const ResearchInked = meta.story({ render: () => <ResearchTable variant="inked" /> });
