"use client";
import { LiveChart } from "@datacrusade1999/riso-tape/react";

const points = [31, 44, 38, 52, 47, 60, 41, 55, 49, 63, 58, 46].map((value, at) => ({
  at: new Date(Date.UTC(2026, 0, 1, 9, 0, at * 10)),
  value,
  share: 0.2,
}));

export default function Example() {
  return (
    <LiveChart
      title="Queries every 10 seconds"
      unit="queries"
      shareLabel="blocked"
      points={points}
      yMax={80}
      status="live"
      intervalSeconds={10}
    />
  );
}
