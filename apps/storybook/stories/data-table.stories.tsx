import { Button, type Column, DataTable, type TableSort } from "@datacrusade1999/riso-tape/react";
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
