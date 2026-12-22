// DataTable (plan 3.14, batch 9).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { type Column, DataTable } from "./data-table";

interface Loop {
  id: string;
  name: string;
  host: string;
  runs: number;
  owner: string;
}

const ROWS: Loop[] = [
  { id: "a", name: "loop-prod", host: "prod.example.com", runs: 1204, owner: "Ops" },
  { id: "b", name: "loop-stage", host: "stage.example.com", runs: 88, owner: "QA" },
];

const COLUMNS: Column<Loop>[] = [
  { id: "name", header: "Name", cell: (r) => r.name, sortable: true },
  { id: "host", header: "Host", cell: (r) => r.host, mono: true },
  { id: "runs", header: "Runs", cell: (r) => r.runs, numeric: true, sortable: true },
  { id: "owner", header: "Owner", cell: (r) => r.owner, priority: "low" },
];

const base = { caption: "Loops", columns: COLUMNS, rows: ROWS, getRowId: (r: Loop) => r.id };

describe("DataTable", () => {
  test("a captioned table with column and row headers; numbers end-aligned", async () => {
    const { container } = render(<DataTable {...base} />);
    const table = screen.getByRole("table", { name: "Loops" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
    expect(within(table).getAllByRole("rowheader").map((c) => c.textContent)).toEqual(["loop-prod", "loop-stage"]);
    expect(within(table).getByText("1204").getAttribute("data-align")).toBe("end");
    await expectNoA11yViolations(container);
  });

  test("sorting: aria-sort on the th, the button names the next direction, the caller is told", async () => {
    const onSortChange = vi.fn();
    render(<DataTable {...base} sort={{ columnId: "runs", direction: "ascending" }} onSortChange={onSortChange} />);
    const table = screen.getByRole("table");
    const runs = within(table).getByRole("columnheader", { name: /Runs/ });
    expect(runs.getAttribute("aria-sort")).toBe("ascending");
    expect(within(table).getByRole("columnheader", { name: /Name/ }).getAttribute("aria-sort")).toBe("none");
    expect(within(table).getByRole("columnheader", { name: "Host" }).hasAttribute("aria-sort")).toBe(false);
    const button = within(runs).getByRole("button");
    expect(button.textContent).toContain("sort descending");
    await userEvent.click(button);
    expect(onSortChange).toHaveBeenCalledWith({ columnId: "runs", direction: "descending" });
  });

  test("selected rows carry data-selected and hidden Selected text", () => {
    render(<DataTable {...base} selectedIds={new Set(["b"])} />);
    const row = within(screen.getByRole("table")).getByRole("rowheader", { name: /loop-stage/ }).closest("tr") as HTMLElement;
    expect(row.getAttribute("data-selected")).toBe("true");
    expect(row.textContent).toContain("Selected loop-stage");
  });

  test("loading: aria-busy and five skeleton rows; the head stays", () => {
    render(<DataTable {...base} state="loading" />);
    const table = screen.getByRole("table");
    expect(table.getAttribute("aria-busy")).toBe("true");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(5);
    expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
  });

  test("error and empty rows replace the body", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<DataTable {...base} state="error" error={{ message: "We couldn't load the loops.", onRetry }} />);
    const table = screen.getByRole("table");
    const cell = table.querySelector("tbody td") as HTMLElement;
    expect(cell.getAttribute("colspan")).toBe("4");
    await userEvent.click(within(table).getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(<DataTable {...base} state="empty" empty={{ title: "No loops yet", body: "Start one to see it here." }} />);
    expect(within(screen.getByRole("table")).getByText("No loops yet")).toBeTruthy();
  });

  test("stacked records: title, label and value pairs, low priority under More, no repeated ids", () => {
    const { container } = render(<DataTable {...base} titleColumnId="name" />);
    const records = container.querySelectorAll(".rt-data-table__record");
    expect(records).toHaveLength(2);
    const first = records[0] as HTMLElement;
    expect(first.querySelector(".rt-data-table__title")?.textContent).toBe("loop-prod");
    expect(Array.from(first.querySelectorAll(":scope > dl dt")).map((d) => d.textContent)).toEqual(["Host", "Runs"]);
    expect(first.querySelector("details dt")?.textContent).toBe("Owner");
    const ids = Array.from(container.querySelectorAll("[id]")).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("over 100 rows (or stack false): a focusable region named by the caption, no records", () => {
    const many = Array.from({ length: 101 }, (_, i) => ({ ...ROWS[0], id: `r${i}` }) as Loop);
    const { container } = render(<DataTable {...base} rows={many} />);
    const region = screen.getByRole("region", { name: "Loops" });
    expect(region.getAttribute("tabindex")).toBe("0");
    expect(container.querySelector(".rt-data-table__records")).toBeNull();
  });

  test("stacked records are a list named by the caption, even when the caption is hidden", () => {
    render(<DataTable {...base} captionHidden />);
    expect(screen.getByRole("list", { name: "Loops" })).toBeTruthy();
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<DataTable {...base} />);
    unmount();
  });

  test("sorting on a phone: one list above the records, in words that fit the column", () => {
    const onSortChange = vi.fn();
    const { container, rerender } = render(<DataTable {...base} onSortChange={onSortChange} />);
    const records = container.querySelector<HTMLElement>(".rt-data-table__records")!;
    const list = () => within(records).getByLabelText<HTMLSelectElement>("Sort by");
    expect([...list().options].map((o) => o.text)).toEqual(["Not sorted", "Name, A to Z", "Name, Z to A", "Runs, lowest first", "Runs, highest first"]);
    expect(list().selectedOptions[0]?.text).toBe("Not sorted");
    fireEvent.change(list(), { target: { value: "runs:descending" } });
    expect(onSortChange).toHaveBeenCalledWith({ columnId: "runs", direction: "descending" });
    rerender(<DataTable {...base} sort={{ columnId: "runs", direction: "descending" }} onSortChange={onSortChange} />);
    expect(list().selectedOptions[0]?.text).toBe("Runs, highest first");
    expect(list().options).toHaveLength(4);
  });

  test("sorting on a phone: the column and its direction apart, or chips", () => {
    const onSortChange = vi.fn();
    const sort = { columnId: "runs", direction: "descending" } as const;
    const { container, rerender } = render(<DataTable {...base} sort={sort} onSortChange={onSortChange} phoneSort="split" />);
    const records = () => within(container.querySelector<HTMLElement>(".rt-data-table__records")!);
    fireEvent.change(records().getByLabelText("Sort by"), { target: { value: "name" } });
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: "name", direction: "ascending" });
    fireEvent.click(records().getByRole("button", { name: "Highest first, sort ascending", hidden: true }));
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: "runs", direction: "ascending" });

    rerender(<DataTable {...base} sort={sort} onSortChange={onSortChange} phoneSort="chips" />);
    const chips = within(records().getByRole("group", { name: "Sort by", hidden: true }));
    expect(chips.getAllByRole("button", { hidden: true }).map((b) => [b.textContent, b.getAttribute("aria-pressed")])).toEqual([["Name", "false"], ["Runs, highest first", "true"]]);
    fireEvent.click(chips.getByRole("button", { name: "Runs, highest first", hidden: true }));
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: "runs", direction: "ascending" });
  });

  test("a column can say its own sort words, and nothing to sort shows no sort control", () => {
    const columns = base.columns.map((c) => (c.id === "name" ? { ...c, sortWords: { ascending: "oldest first", descending: "newest first" } } : { ...c, sortable: false }));
    const { container, rerender } = render(<DataTable {...base} columns={columns} sort={{ columnId: "name", direction: "ascending" }} onSortChange={() => {}} />);
    const select = () => container.querySelector<HTMLSelectElement>(".rt-data-table__records select");
    expect([...select()!.options].map((o) => o.text)).toEqual(["Name, oldest first", "Name, newest first"]);
    rerender(<DataTable {...base} columns={columns} />);
    expect(select()).toBeNull();
  });
});
