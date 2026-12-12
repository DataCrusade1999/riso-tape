"use client";
import { type JSX, type ReactNode, useId } from "react";
import { Button } from "../button/button";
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
  /** low: moves under "More" in the stacked phone record. */
  priority?: "high" | "low";
  /** Text for the label in a stacked record and the sort button; defaults to the header when it is a string. */
  label?: string;
  /** Skeleton width for the loading rows. Default "80%". */
  skeletonWidth?: number | string;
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
  className?: string;
}

const STACK_LIMIT = 100;
const LOADING_ROWS = 5;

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
  stack = true,
  titleColumnId,
  moreLabel = "More",
  selectedLabel = "Selected",
  sortAscendingLabel = "sort ascending",
  sortDescendingLabel = "sort descending",
  className,
}: DataTableProps<T>): JSX.Element {
  const captionId = useId();
  const stacked = stack && rows.length <= STACK_LIMIT;
  const titleCol = (columns.find((c) => c.id === titleColumnId) ?? columns[0]) as Column<T>;
  const span = columns.length;
  const align = (c: Column<T>) => c.align ?? (c.numeric ? "end" : "start");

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
              <TableCell key={c.id} align={align(c)} mono={c.mono}>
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
      <TableHead>
        <tr>
          {columns.map((c) => {
            const active = sort?.columnId === c.id ? sort.direction : undefined;
            const next = active === "ascending" ? "descending" : "ascending";
            return (
              <TableHeaderCell key={c.id} align={align(c)} aria-sort={c.sortable ? (active ?? "none") : undefined}>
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
    </Table>
  );

  return (
    <div className={className ? `rt-data-table ${className}` : "rt-data-table"} data-stacked={stacked ? "" : undefined} data-variant={variant}>
      {stacked ? (
        table
      ) : (
        // A wide table scrolls in its own region, focusable so keyboard users can scroll it.
        <div className="rt-data-table__scroll" role="region" aria-labelledby={captionId} tabIndex={0}>
          {table}
        </div>
      )}
      {stacked ? (
        <div className="rt-data-table__records">
          {/* The table, and its caption, are hidden here, so the records carry the label. */}
          <p id={`${captionId}-records`} className={captionHidden ? "rt-visually-hidden" : "rt-table__caption"}>
            {caption}
          </p>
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
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
