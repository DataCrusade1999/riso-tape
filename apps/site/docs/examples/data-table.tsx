"use client";
import { type Column, DataTable, StatusBadge } from "@datacrusade1999/riso-tape/react";

interface Loop {
  id: string;
  name: string;
  plays: number;
  status: "live" | "paused";
}

const columns: Column<Loop>[] = [
  { id: "name", header: "Loop", cell: (loop) => loop.name },
  { id: "status", header: "Status", cell: (loop) => <StatusBadge status={loop.status} size="chip" /> },
  { id: "plays", header: "Plays", cell: (loop) => loop.plays, align: "end", numeric: true },
];

const rows: Loop[] = [
  { id: "1", name: "Evening loop", plays: 214, status: "live" },
  { id: "2", name: "Rain loop", plays: 87, status: "paused" },
];

export default function Example() {
  return <DataTable caption="Loops" columns={columns} rows={rows} getRowId={(loop) => loop.id} titleColumnId="name" />;
}
