// Election night in a place that does not exist. Every name and number is invented.
import type { ChartPoint, DataSlot } from "@datacrusade1999/riso-tape/react";

export const SEATS = 60;

export interface Party {
  name: string;
  slot: DataSlot | "other";
  won: number;
  leading: number;
  /** Percent of the votes counted, and points up or down on last time. */
  share: number;
  change: number;
}

export const parties: Party[] = [
  { name: "Harbour Party", slot: 1, won: 19, leading: 4, share: 38.2, change: 3.1 },
  { name: "Meadow League", slot: 2, won: 15, leading: 5, share: 31.5, change: -2.4 },
  { name: "Lantern Front", slot: 3, won: 8, leading: 2, share: 15.1, change: 0.9 },
  { name: "Orchard Union", slot: 4, won: 4, leading: 1, share: 9.8, change: -1.2 },
  { name: "Others", slot: "other", won: 2, leading: 0, share: 5.4, change: -0.4 },
];

/** One count every ten minutes, the newest at 23:40. */
export const lastCount = Date.UTC(2026, 0, 1, 23, 40);
export const counts: ChartPoint[] = Array.from({ length: 30 }, (_, i) => ({
  at: lastCount - (29 - i) * 600_000,
  value: Math.round((42 + 11 * Math.sin(i / 2.6) + 5 * Math.sin(i * 1.9)) * 100) * 10,
}));
export const votesCounted = counts.reduce((sum, count) => sum + (count.value ?? 0), 0);

export const clock = (at: Date | number) => new Date(at).toISOString().slice(11, 16);
