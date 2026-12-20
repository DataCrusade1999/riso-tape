import type { ComponentProps, JSX } from "react";
import { cx } from "../internal/cx";

/** Native table primitives (plan 3.14), server-safe. DataTable builds on them. */
export function Table({ className, variant = "plain", ...rest }: ComponentProps<"table"> & { variant?: "plain" | "inked" }): JSX.Element {
  return <table {...rest} className={cx("rt-table", className)} data-variant={variant} />;
}
export function TableCaption({ className, visuallyHidden, ...rest }: ComponentProps<"caption"> & { visuallyHidden?: boolean }): JSX.Element {
  return <caption {...rest} className={cx(visuallyHidden ? "rt-visually-hidden" : "rt-table__caption", className)} />;
}
export function TableHead(props: ComponentProps<"thead">): JSX.Element {
  return <thead {...props} />;
}
export function TableBody(props: ComponentProps<"tbody">): JSX.Element {
  return <tbody {...props} />;
}
export function TableRow({ selected, ...rest }: ComponentProps<"tr"> & { selected?: boolean }): JSX.Element {
  return <tr {...rest} data-selected={selected ? "true" : undefined} />;
}
export function TableHeaderCell({ scope = "col", align, className, ...rest }: Omit<ComponentProps<"th">, "align"> & { align?: "start" | "end" }): JSX.Element {
  return <th {...rest} scope={scope} className={cx("rt-table__th", className)} data-align={align} />;
}
export function TableCell({ align, mono, className, ...rest }: Omit<ComponentProps<"td">, "align"> & { align?: "start" | "end"; mono?: boolean }): JSX.Element {
  return <td {...rest} className={cx("rt-table__td", className)} data-align={align} data-mono={mono ? "" : undefined} />;
}
