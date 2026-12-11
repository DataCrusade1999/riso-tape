/** "12s ago", "4 min ago" under an hour, then the clock time ("14:02"). Server-safe. */
export function relativeTime(at: number, now: number): { short: string; long: string } {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return { short: `${s}s ago`, long: `Last report ${s}s ago` };
  if (s < 3600) {
    const m = Math.floor(s / 60);
    return { short: `${m} min ago`, long: `Last report ${m} min ago` };
  }
  const d = new Date(at);
  const clock = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return { short: clock, long: `Last report at ${clock}` };
}
