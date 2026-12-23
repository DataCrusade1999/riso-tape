import { StatusBadge } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <StatusBadge status="live" />
      <StatusBadge status="paused" />
      <StatusBadge status="down" />
      <StatusBadge status="stale" />
      <StatusBadge status="cached" />
    </>
  );
}
