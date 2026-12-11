import { LiveLog, type LogEntry } from "@datacrusade1999/riso-tape/react";
import { type JSX, useEffect, useRef, useState } from "react";
import preview from "../.storybook/preview";

// Fake data for the story only (never published): a stream of DNS queries.
const SOURCES = ["laptop", "phone", "tv", "printer"];
const DOMAINS = ["example.com", "cdn.example.net", "api.example.org", "tracker.example.io", "a-very-long-subdomain.of.an.example-domain.example.com"];
const RESULTS = ["allowed", "allowed", "cached", "blocked"] as const;
let seq = 0;
const next = (at: number): LogEntry => {
  const k = seq++;
  return { id: `q${k}`, at, source: SOURCES[k % SOURCES.length]!, domain: DOMAINS[k % DOMAINS.length]!, result: RESULTS[k % RESULTS.length]! };
};
const T0 = new Date(2026, 11, 10, 14, 2, 0).getTime();
const seed = (n: number) => Array.from({ length: n }, (_, i) => next(T0 + i * 1000)).reverse();

/** Static: a full log, so screenshots and checks are stable. */
function StaticLog(): JSX.Element {
  const [entries] = useState(() => seed(16));
  return <LiveLog label="Recent queries" entries={entries} data-testid="log" />;
}

/** Streaming: a new query every 300ms, faster than the tick. */
function StreamingLog(): JSX.Element {
  const [entries, setEntries] = useState(() => seed(4));
  const at = useRef(T0 + 4000);
  useEffect(() => {
    const id = setInterval(() => {
      at.current += 300;
      setEntries((e) => [next(at.current), ...e].slice(0, 50));
    }, 300);
    return () => clearInterval(id);
  }, []);
  return <LiveLog label="Recent queries" entries={entries} data-testid="log" />;
}

function NarrowLog(): JSX.Element {
  const [entries] = useState(() => seed(10));
  return (
    <div style={{ maxInlineSize: "400px" }}>
      <LiveLog label="Recent queries" entries={entries} data-testid="log" />
    </div>
  );
}

const meta = preview.meta({ title: "Components/LiveLog", component: LiveLog, parameters: { layout: "padded" } });

export const States = meta.story({ render: () => <StaticLog /> });
export const Streaming = meta.story({ render: () => <StreamingLog /> });
export const Narrow = meta.story({ render: () => <NarrowLog /> });
export const Empty = meta.story({ args: { label: "Recent queries", entries: [] } });
export const ErrorState = meta.story({ args: { label: "Recent queries", entries: [], status: "error", onRetry: () => {} } });
