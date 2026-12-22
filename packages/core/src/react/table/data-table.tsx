"use client";
import { type JSX, type ReactNode, useId } from "react";
import { Button } from "../button/button";
import { FilterChip } from "../chip/filter-chip";
import { Select } from "../control/select";
import { Skeleton } from "../feedback/skeleton-block";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeaderCell, TableRow } from "./table";

export interface Column<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "start" | "end";
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  /** 14px mono, for ids and hosts. */
  mono?: boolean;
  sortable?: boolean;
  /** The two orders in the phone's sort control. Default "lowest first" and "highest first" for a numeric column, else "A to Z" and "Z to A". */
  sortWords?: { ascending: string; descending: string };
  /** low: moves under "More" in the stacked phone record. */
  priority?: "high" | "low";
  /** Text for the label in a stacked record and the sort button; defaults to the header when it is a string. */
  label?: string;
  /** Skeleton width for the loading rows. Default "80%". */
  skeletonWidth?: number | string;
  /** Neighbours with the same group share a header over theirs. */
  group?: string;
  /** Its cell in the totals row, which shows once any column has one. The first column's names the row. */
  total?: ReactNode;
}

export interface TableSort {
  columnId: string;
  direction: "ascending" | "descending";
}

export interface DataTableProps<T> {
  /** Required: names the table. */
  caption: ReactNode;
  captionHidden?: boolean;
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** inked: a blue head with paper text and a 2px navy outer border. */
  variant?: "plain" | "inked";
  /** Controlled by the caller. */
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  selectedIds?: ReadonlySet<string>;
  state?: "ready" | "loading" | "error" | "empty";
  error?: { message: ReactNode; onRetry: () => void; retryLabel?: string };
  empty?: { title: string; body?: ReactNode; action?: ReactNode };
  /** Over the table and the records: Download, Cite, a filter. The app does the work. */
  actions?: ReactNode;
  /** The header stays in sight: at the top of the page, or of the scroll region when there is one. */
  stickyHeader?: boolean;
  /** Height of the scroll region (over 100 rows, or stack={false}); past it the rows scroll. */
  maxHeight?: number | string;
  /** Stacked records at 600px and below (default true); false keeps the table in a scroll region. */
  stack?: boolean;
  /** The column whose cell is the title of a stacked record. Default: the first column. */
  titleColumnId?: string;
  /** "More" summary in stacked records. Default "More". */
  moreLabel?: string;
  /** Hidden text in the first cell of a selected row. Default "Selected". */
  selectedLabel?: string;
  /** Hidden sort button suffixes. Defaults "sort ascending" and "sort descending". */
  sortAscendingLabel?: string;
  sortDescendingLabel?: string;
  /**
   * How stacked records are sorted, as they have no header buttons (board B28). "list" (default): one
   * picker with every order. "split": the column in a picker, the direction on a button. "chips": a
   * chip for each column; pressing the chosen one turns the order round.
   */
  phoneSort?: "list" | "split" | "chips";
  /** Label of the phone's sort control. Default "Sort by". */
  sortByLabel?: string;
  /** What the phone's sort control says while `sort` is not set. Default "Not sorted". */
  unsortedLabel?: string;
  className?: string;
}

const STACK_LIMIT = 100;
const LOADING_ROWS = 5;

type Direction = TableSort["direction"];

const flip = (d: Direction): Direction => (d === "ascending" ? "descending" : "ascending");

const orderWord = <T,>(c: Column<T>, d: Direction) =>
  (c.sortWords ?? (c.numeric ? { ascending: "lowest first", descending: "highest first" } : { ascending: "A to Z", descending: "Z to A" }))[d];

const textOf = <T,>(c: Column<T>) => c.label ?? (typeof c.header === "string" ? c.header : c.id);

/**
 * DataTable (plan 3.14): a native table with a required caption, controlled sorting (a button
 * in each sortable `th`, `aria-sort` on the `th`), selected rows, and loading, error and empty
 * rows that replace the body. At 600px and below it shows stacked records instead (both are
 * rendered; CSS shows one, so there is no hydration swap). Over 100 rows, or with stack={false},
 * the table scrolls in a labelled region instead. Client component (the sort buttons).
 */
export function DataTable<T>({
  caption,
  captionHidden = false,
  columns,
  rows,
  getRowId,
  variant = "plain",
  sort,
  onSortChange,
  selectedIds,
  state = "ready",
  error,
  empty,
  actions,
  stickyHeader = false,
  maxHeight,
  stack = true,
  titleColumnId,
  moreLabel = "More",
  selectedLabel = "Selected",
  sortAscendingLabel = "sort ascending",
  sortDescendingLabel = "sort descending",
  phoneSort = "list",
  sortByLabel = "Sort by",
  unsortedLabel = "Not sorted",
  className,
}: DataTableProps<T>): JSX.Element {
  const captionId = useId();
  const stacked = stack && rows.length <= STACK_LIMIT;
  const titleCol = (columns.find((c) => c.id === titleColumnId) ?? columns[0]) as Column<T>;
  const span = columns.length;
  const align = (c: Column<T>) => c.align ?? (c.numeric ? "end" : "start");

  // Runs of neighbours in one group; a column with no group is a run with no name.
  const groups: { name?: string; span: number }[] = [];
  for (const c of columns) {
    const last = groups.at(-1);
    if (last && last.name === c.group) last.span++;
    else groups.push({ name: c.group, span: 1 });
  }
  const grouped = groups.some((g) => g.name);
  const start = (i: number) => (i > 0 && columns[i]!.group !== columns[i - 1]!.group ? "" : undefined);
  const totals = state === "ready" && columns.some((c) => c.total != null);

  const stateRow = (content: ReactNode, kind: string) => (
    <TableRow className="rt-table__state-row">
      <TableCell colSpan={span} className={`rt-table__state rt-table__state--${kind}`}>
        {content}
      </TableCell>
    </TableRow>
  );

  const errorBlock = error ? (
    <div className="rt-table__error">
      <p className="rt-table__error-message">
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M8 1 15 14H1z" fill="currentColor" />
        </svg>
        <span>{error.message}</span>
      </p>
      <Button variant="primary" onClick={error.onRetry}>{error.retryLabel ?? "Try again"}</Button>
    </div>
  ) : null;

  const emptyBlock = empty ? (
    <div className="rt-table__empty">
      <p className="rt-table__empty-title">{empty.title}</p>
      {empty.body ? <div>{empty.body}</div> : null}
      {empty.action}
    </div>
  ) : null;

  // The records' own sort control. It stays through loading, so focus is not lost when a sort refetches.
  let sorter: ReactNode = null;
  const sortable = columns.filter((c) => c.sortable);
  if (stacked && onSortChange && sortable.length && state !== "empty") {
    const current = sortable.find((c) => c.id === sort?.columnId);
    const order = (c: Column<T>, d: Direction) => `${textOf(c)}, ${orderWord(c, d)}`;
    if (phoneSort === "chips") {
      sorter = (
        <div className="rt-chip-group" role="group" aria-label={sortByLabel}>
          {sortable.map((c) => {
            const on = c === current && sort;
            return (
              <FilterChip key={c.id} pressed={Boolean(on)} onPressedChange={() => onSortChange({ columnId: c.id, direction: on ? flip(on.direction) : "ascending" })}>
                {on ? order(c, on.direction) : textOf(c)}
              </FilterChip>
            );
          })}
        </div>
      );
    } else if (phoneSort === "split") {
      const word = current && sort ? orderWord(current, sort.direction) : "";
      sorter = (
        <div className="rt-data-table__split">
          <Select
            native
            label={sortByLabel}
            placeholder={current ? undefined : unsortedLabel}
            options={sortable.map((c) => ({ value: c.id, label: textOf(c) }))}
            value={current?.id ?? ""}
            onValueChange={(columnId) => onSortChange({ columnId, direction: "ascending" })}
          />
          {current && sort ? (
            <button type="button" className="rt-select__trigger rt-data-table__direction" onClick={() => onSortChange({ columnId: current.id, direction: flip(sort.direction) })}>
              <span className="rt-visually-hidden">{`${word.charAt(0).toUpperCase()}${word.slice(1)}, ${sort.direction === "ascending" ? sortDescendingLabel : sortAscendingLabel}`}</span>
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <path d={sort.direction === "ascending" ? "M10 17V3M4 9l6-6 6 6" : "M10 3v14M4 11l6 6 6-6"} fill="none" stroke="currentColor" strokeWidth="2.5" />
              </svg>
            </button>
          ) : null}
        </div>
      );
    } else {
      sorter = (
        <Select
          native
          label={sortByLabel}
          placeholder={current ? undefined : unsortedLabel}
          options={sortable.flatMap((c) => (["ascending", "descending"] as const).map((d) => ({ value: `${c.id}:${d}`, label: order(c, d) })))}
          value={current && sort ? `${current.id}:${sort.direction}` : ""}
          onValueChange={(v) => {
            const at = v.lastIndexOf(":");
            onSortChange({ columnId: v.slice(0, at), direction: v.slice(at + 1) as Direction });
          }}
        />
      );
    }
  }

  let body: ReactNode;
  if (state === "loading") {
    body = Array.from({ length: LOADING_ROWS }, (_, i) => (
      <TableRow key={i} aria-hidden="true">
        {columns.map((c) => (
          <TableCell key={c.id} align={align(c)}>
            <Skeleton width={c.skeletonWidth ?? "80%"} height={16} />
          </TableCell>
        ))}
      </TableRow>
    ));
  } else if (state === "error") {
    body = stateRow(errorBlock, "error");
  } else if (state === "empty") {
    body = stateRow(emptyBlock, "empty");
  } else {
    body = rows.map((row) => {
      const id = getRowId(row);
      const selected = selectedIds?.has(id) ?? false;
      return (
        <TableRow key={id} selected={selected}>
          {columns.map((c, i) => {
            const content = (
              <>
                {i === 0 && selected ? <span className="rt-visually-hidden">{selectedLabel} </span> : null}
                {c.cell(row)}
              </>
            );
            return i === 0 ? (
              <th key={c.id} scope="row" className="rt-table__td rt-table__rowhead" data-align={align(c)} data-mono={c.mono ? "" : undefined}>
                {content}
              </th>
            ) : (
              <TableCell key={c.id} align={align(c)} mono={c.mono} data-group-start={start(i)}>
                {content}
              </TableCell>
            );
          })}
        </TableRow>
      );
    });
  }

  const table = (
    <Table variant={variant} aria-busy={state === "loading" || undefined} className="rt-data-table__table">
      <TableCaption visuallyHidden={captionHidden} id={captionId}>
        {caption}
      </TableCaption>
      {grouped ? groups.map((g, i) => <colgroup key={i} span={g.span} />) : null}
      <TableHead>
        {grouped ? (
          <tr className="rt-table__groups">
            {groups.map((g, i) =>
              g.name ? (
                <TableHeaderCell key={i} scope="colgroup" colSpan={g.span} data-group-start={i ? "" : undefined}>
                  {g.name}
                </TableHeaderCell>
              ) : (
                <td key={i} className="rt-table__th" colSpan={g.span} data-group-start={i ? "" : undefined} />
              ),
            )}
          </tr>
        ) : null}
        <tr>
          {columns.map((c, i) => {
            const active = sort?.columnId === c.id ? sort.direction : undefined;
            const next: Direction = active ? flip(active) : "ascending";
            return (
              <TableHeaderCell key={c.id} align={align(c)} data-group-start={start(i)} aria-sort={c.sortable ? (active ?? "none") : undefined}>
                {c.sortable && onSortChange ? (
                  <button type="button" className="rt-table__sort" onClick={() => onSortChange({ columnId: c.id, direction: next })}>
                    {c.header}
                    <svg className="rt-table__sort-glyph" viewBox="0 0 12 12" aria-hidden="true" focusable="false" data-direction={active ?? "none"}>
                      <path d="M6 1 10 5H2zM6 11 2 7h8z" fill="currentColor" />
                    </svg>
                    <span className="rt-visually-hidden">, {next === "ascending" ? sortAscendingLabel : sortDescendingLabel}</span>
                  </button>
                ) : (
                  c.header
                )}
              </TableHeaderCell>
            );
          })}
        </tr>
      </TableHead>
      <TableBody>{body}</TableBody>
      {totals ? (
        <tfoot>
          <tr className="rt-table__totals">
            {columns.map((c, i) =>
              i === 0 && c.total != null ? (
                <th key={c.id} scope="row" className="rt-table__td rt-table__rowhead" data-align={align(c)}>
                  {c.total}
                </th>
              ) : (
                <TableCell key={c.id} align={align(c)} mono={c.mono} data-group-start={start(i)}>
                  {c.total}
                </TableCell>
              ),
            )}
          </tr>
        </tfoot>
      ) : null}
    </Table>
  );

  return (
    <div className={className ? `rt-data-table ${className}` : "rt-data-table"} data-stacked={stacked ? "" : undefined} data-sticky={stickyHeader ? "" : undefined} data-variant={variant}>
      {actions ? <div className="rt-data-table__actions">{actions}</div> : null}
      {stacked ? (
        table
      ) : (
        // A wide table scrolls in its own region, focusable so keyboard users can scroll it.
        <div className="rt-data-table__scroll" role="region" aria-labelledby={captionId} tabIndex={0} style={maxHeight === undefined ? undefined : { maxBlockSize: maxHeight }}>
          {table}
        </div>
      )}
      {stacked ? (
        <div className="rt-data-table__records">
          {/* The table, and its caption, are hidden here, so the records carry the label. */}
          <p id={`${captionId}-records`} className={captionHidden ? "rt-visually-hidden" : "rt-table__caption"}>
            {caption}
          </p>
          {sorter ? <div className="rt-data-table__sorter">{sorter}</div> : null}
          {state === "loading" ? (
            <div aria-busy="true">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} large height={96} className="rt-data-table__record-skeleton" />
              ))}
            </div>
          ) : state === "error" ? (
            errorBlock
          ) : state === "empty" ? (
            emptyBlock
          ) : (
            <ul className="rt-data-table__list" aria-labelledby={`${captionId}-records`}>
              {rows.map((row) => {
                const id = getRowId(row);
                const selected = selectedIds?.has(id) ?? false;
                const others = columns.filter((c) => c !== titleCol);
                const high = others.filter((c) => c.priority !== "low");
                const low = others.filter((c) => c.priority === "low");
                const pairs = (cols: Column<T>[]) => (
                  <dl className="rt-data-table__pairs">
                    {cols.map((c) => (
                      <div key={c.id}>
                        <dt>{textOf(c)}</dt>
                        <dd data-mono={c.mono ? "" : undefined} data-numeric={c.numeric ? "" : undefined}>
                          {c.cell(row)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                );
                return (
                  <li key={id} className="rt-data-table__record" data-selected={selected ? "true" : undefined}>
                    <p className="rt-data-table__title">
                      {selected ? <span className="rt-visually-hidden">{selectedLabel} </span> : null}
                      {titleCol.cell(row)}
                    </p>
                    {pairs(high)}
                    {low.length ? (
                      <details className="rt-data-table__more">
                        <summary>{moreLabel}</summary>
                        {pairs(low)}
                      </details>
                    ) : null}
                  </li>
                );
              })}
              {totals ? (
                <li className="rt-data-table__record" data-total="">
                  {columns[0]!.total != null ? <p className="rt-data-table__title">{columns[0]!.total}</p> : null}
                  <dl className="rt-data-table__pairs">
                    {columns
                      .filter((c, i) => i > 0 && c.total != null)
                      .map((c) => (
                        <div key={c.id}>
                          <dt>{textOf(c)}</dt>
                          <dd data-numeric={c.numeric ? "" : undefined}>{c.total}</dd>
                        </div>
                      ))}
                  </dl>
                </li>
              ) : null}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
