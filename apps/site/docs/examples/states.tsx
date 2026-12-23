import { Counter, CounterGroup, EmptyState, ErrorState, OfflineBar } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <CounterGroup>
        <Counter label="Queries today" value={48210} delta="+312 in the last minute" />
        <Counter label="Devices" value={null} reason="The router didn't answer" />
      </CounterGroup>
      <EmptyState title="No loops yet" body="Loops you start show here." />
      <ErrorState title="Couldn't load the loops" body="The server took too long to answer." code="E-504" focusOnMount={false} />
      <OfflineBar since="14:32" />
    </>
  );
}
