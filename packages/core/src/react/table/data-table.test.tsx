// DataTable (plan 3.14, batch 9).
import { render, screen, within } from "@testing-library/react";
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
});
