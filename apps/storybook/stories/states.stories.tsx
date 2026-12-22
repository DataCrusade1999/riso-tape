import { Button, Counter, CounterGroup, EmptyState, ErrorState, OfflineBar } from "@datacrusade1999/riso-tape/react";
import { useEffect, useState } from "react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/Counter and states", parameters: { layout: "padded" } });

const fmt = (n: number) => new Intl.NumberFormat("en-GB").format(n);

/** Counters in a group: a KPI that rolls every second (width reserved), zero, and null with a reason. */
export const Counters = meta.story({
  render: function Render() {
    const [n, setN] = useState(1196);
    useEffect(() => {
      const t = setInterval(() => setN((v) => v + 7), 1000);
      return () => clearInterval(t);
    }, []);
    return (
      <CounterGroup>
        <Counter label="Runs today" value={n} format={fmt} widthCh={6} delta="+7 a second" />
        <Counter label="Errors" value={0} format={fmt} />
        <Counter label="Queue depth" value={null} reason="No reports" />
        <Counter label="Jobs done" value={48} format={(jobs) => `${jobs} of 60`} />
      </CounterGroup>
    );
  },
});

/** Readouts in Sixtyfour at md, lg and xl (static: BLED 20, SCAN 0). */
export const Readouts = meta.story({
  render: () => (
    <CounterGroup>
      <Counter label="Latency, ms" value={42} variant="readout" size="md" />
      <Counter label="Latency, ms" value={42} variant="readout" size="lg" />
      <Counter label="Latency, ms" value={42} variant="readout" size="xl" />
    </CounterGroup>
  ),
});

export const Empty = meta.story({
  render: () => <EmptyState title="No loops yet" body="Loops you start show here, newest first." action={<Button variant="primary">Start a loop</Button>} />,
});

export const Error = meta.story({
  render: () => (
    <ErrorState
      title="We couldn't load the loops"
      body="Check your connection, then try again."
      onRetry={() => {}}
      homeHref="#"
      code="ERR_LOOPS_503"
      focusOnMount={false}
    />
  ),
});

export const NotFound = meta.story({
  render: () => <ErrorState variant="not-found" title="That page is not here." body="Check the address, or start from the home page." homeHref="#" focusOnMount={false} />,
});

export const Offline = meta.story({ render: () => <OfflineBar since="14:02" /> });

/** Under Bands. */
export const Bands = meta.story({
  globals: { theme: "bands" },
  render: () => (
    <div style={{ display: "grid", gap: 24 }}>
      <EmptyState title="No loops yet" body="Loops you start show here." action={<Button variant="primary">Start a loop</Button>} />
      <ErrorState title="We couldn't load the loops" body="Check your connection, then try again." onRetry={() => {}} focusOnMount={false} />
    </div>
  ),
});
