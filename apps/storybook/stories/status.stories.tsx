import {
  Button,
  Chip,
  deriveStatus,
  FilterChipGroup,
  FilterChipGroupItem,
  Heartbeat,
  LiveStatusBadge,
  type Status,
  StatusBadge,
} from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, type JSX, useEffect, useState } from "react";
import preview from "../.storybook/preview";

const STATUSES: Status[] = ["live", "paused", "down", "stale", "cached"];
const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--rt-space-16)", marginBlockEnd: "var(--rt-space-32)" };
const heading: CSSProperties = { margin: "0 0 var(--rt-space-12)", font: "800 18px/1.3 var(--rt-font-family-text)" };

function StatusStates(): JSX.Element {
  return (
    <div>
      <h2 style={heading}>Status badges</h2>
      <div style={row}>
        {STATUSES.map((s) => (
          <StatusBadge key={s} status={s} label={s === "stale" ? "Stale, 3 min" : undefined} data-testid={`badge-${s}`} />
        ))}
      </div>
      <h2 style={heading}>Chip size</h2>
      <div style={row}>
        {STATUSES.map((s) => (
          <StatusBadge key={s} status={s} size="chip" />
        ))}
      </div>
      <h2 style={heading}>Tags</h2>
      <div style={row}>
        <Chip data-testid="chip-public">Public</Chip>
        <Chip tone="outline">Sign in</Chip>
        <Chip tone="down" data-testid="chip-down">Down</Chip>
      </div>
      <h2 style={heading}>Filter chips</h2>
      <FilterChipGroup type="multiple" aria-label="Result" defaultValue={["blocked"]} style={{ marginBlockEnd: "var(--rt-space-32)" }}>
        <FilterChipGroupItem value="allowed" data-testid="filter-off">Allowed</FilterChipGroupItem>
        <FilterChipGroupItem value="cached">Cached</FilterChipGroupItem>
        <FilterChipGroupItem value="blocked" data-testid="filter-on">Blocked</FilterChipGroupItem>
        <FilterChipGroupItem value="other" disabled>Other</FilterChipGroupItem>
      </FilterChipGroup>
      <h2 style={heading}>Heartbeat</h2>
      <div style={{ display: "grid", gap: "var(--rt-space-16)" }}>
        <Heartbeat status="live" lastReportAt={Date.now() - 12_000} data-testid="heartbeat" />
        <Heartbeat status="paused" lastReportAt={Date.now() - 95_000} />
        <Heartbeat status="down" lastReportAt={Date.now() - 300_000} />
        <Heartbeat status="stale" lastReportAt={null} />
      </div>
    </div>
  );
}

/** A fake source reporting every 2 seconds, so the dot beats and the badge stays Live. */
function LiveDemo(): JSX.Element {
  const [last, setLast] = useState(() => Date.now());
  const [n, setN] = useState(0);
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      if (!paused) {
        setLast(Date.now());
        setN((k) => k + 1);
      }
    }, 2000);
    return () => clearInterval(id);
  }, [paused]);
  const status = deriveStatus({ lastReportAt: last, intervalMs: 2000, now, paused });
  const beat = status === "paused" ? "paused" : status === "stale" ? "stale" : "live";
  return (
    <div style={{ display: "grid", gap: "var(--rt-space-16)", justifyItems: "start" }}>
      <LiveStatusBadge status={status} heartbeat announce reportKey={n} data-testid="live-badge" />
      <Heartbeat status={beat} lastReportAt={last} reportKey={n} data-testid="live-heartbeat" />
      <Button variant="deep" onClick={() => setPaused((p) => !p)}>
        {paused ? "Resume" : "Pause"}
      </Button>
    </div>
  );
}

const meta = preview.meta({ title: "Components/StatusBadge", component: StatusBadge, parameters: { layout: "padded" } });

export const States = meta.story({ render: () => <StatusStates /> });
export const Live = meta.story({ render: () => <LiveDemo /> });
/** The same badges under data-theme="bands" on Aurora (board B21): teal Live with a tick, coral Down, Nile outlines. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <StatusStates /> });
/** The same badges under data-theme="gazette" on lilac (DESIGN.md 14.1): carbon chrome, the live dot pink beside its word. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <StatusStates /> });

/** The sticker form (B21 option B), opt-in for launch and onboarding pages. */
export const Sticker = meta.story({
  globals: { theme: "bands", ground: "aurora" },
  render: () => (
    <div style={row}>
      {STATUSES.map((s) => (
        <StatusBadge key={s} status={s} sticker label={s === "stale" ? "Stale, 3 min" : undefined} />
      ))}
    </div>
  ),
});

export const Playground = meta.story({ args: { status: "live", size: "badge" } });
