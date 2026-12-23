import { type ChartPoint, Grid, GridItem, LiveChart } from "@datacrusade1999/riso-tape/react";
import { useEffect, useState } from "react";
import preview from "../.storybook/preview";

const T0 = Date.UTC(2026, 0, 1, 14, 0, 0);
const wave = (i: number) => Math.round(50 + 35 * Math.sin(i / 4) + ((i * 7) % 11));
const seed = (n: number, gaps: number[] = []): ChartPoint[] =>
  Array.from({ length: n }, (_, i) => ({ at: T0 + i * 1000, value: gaps.includes(i) ? null : wave(i), share: 0.3 + 0.2 * Math.cos(i / 5) }));

function Streaming() {
  const [points, setPoints] = useState(() => seed(40, [12, 13]));
  useEffect(() => {
    const t = setInterval(() => setPoints((p) => [...p.slice(-60), { at: (p.at(-1)?.at as number) + 1000, value: wave(p.length + 1), share: 0.4 }]), 1000);
    return () => clearInterval(t);
  }, []);
  return <LiveChart points={points} yMax={100} unit="queries" title="Queries per second" status="live" intervalSeconds={1} />;
}

const meta = preview.meta({ title: "Components/LiveChart", parameters: { layout: "padded" } });

/** Streaming once a second; the share overprints pink; two gaps. Tab in and use the arrow keys. */
export const Live = meta.story({ render: () => <Streaming /> });
const still = seed(40, [12, 13, 30]);
export const Static = meta.story({ render: () => <LiveChart points={still} yMax={100} unit="queries" title="Queries per second" status="live" intervalSeconds={1} /> });
/** shareLabel names the second ink in the legend, readout, tooltips and table. */
export const NamedShare = meta.story({ render: () => <LiveChart points={still} yMax={100} unit="queries" shareLabel="blocked" title="Queries per second" status="live" intervalSeconds={1} /> });
/** height="fill" in a GridItem: the plot grows to the row's height, here an 800px neighbour, up to 520px. */
export const FillsItsRow = meta.story({
  render: () => (
    <Grid>
      <GridItem span={7}>
        <LiveChart points={still} yMax={100} unit="queries" title="Queries per second" status="live" intervalSeconds={1} height="fill" />
      </GridItem>
      <GridItem span={5}>
        <div style={{ boxSizing: "border-box", blockSize: 800, border: "2px dotted var(--rt-color-border-rule)" }} />
      </GridItem>
    </Grid>
  ),
});
/** tableControl: a link (the default), a button, or a switch that puts the table in the chart's place. */
export const TableControls = meta.story({
  render: () => (
    <Grid>
      {(["link", "button", "switch"] as const).map((control) => (
        <GridItem span={4} key={control}>
          <LiveChart points={still} yMax={100} unit="queries" title={`With a ${control}`} status="live" intervalSeconds={1} tableControl={control} />
        </GridItem>
      ))}
    </Grid>
  ),
});
export const Paused = meta.story({ render: () => <LiveChart points={still} yMax={100} unit="queries" title="Queries per second" status="paused" pausedSince="14:32" intervalSeconds={1} /> });
export const Loading = meta.story({ render: () => <LiveChart points={[]} yMax={100} unit="queries" title="Queries per second" status="loading" intervalSeconds={1} /> });
export const Empty = meta.story({ render: () => <LiveChart points={[]} yMax={100} unit="queries" title="Queries per second" status="empty" intervalSeconds={5} /> });
export const ErrorState = meta.story({
  name: "Error",
  render: () => <LiveChart points={still} yMax={100} unit="queries" title="Queries per second" status="error" onRetry={() => {}} intervalSeconds={1} />,
});
export const Bands = meta.story({ globals: { theme: "bands" }, render: () => <LiveChart points={still} yMax={100} unit="queries" title="Queries per second" status="live" intervalSeconds={1} /> });
