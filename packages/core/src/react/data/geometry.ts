// The sums behind the data charts (DESIGN.md 14.8): pure functions, no DOM.

export interface Hemicycle {
  width: number;
  height: number;
  cx: number;
  cy: number;
  /** The inner and outer edges of the rows. */
  inner: number;
  outer: number;
  /** A unit's diameter. */
  size: number;
  units: { x: number; y: number }[];
  /** The angle (π at the left end, 0 at the right) of the line after the first `n` units. */
  boundary: (n: number) => number;
}

const RADIUS = 300;
const INNER = 0.4;

/** `n` units in half rings, ordered by angle, so each group fills a wedge from the left end. */
export function hemicycle(n: number): Hemicycle {
  let radii: number[] = [];
  let pitch = 0;
  let room: number[] = [];
  for (let rows = 1; ; rows++) {
    pitch = (RADIUS * (1 - INNER)) / Math.max(1, rows - 1);
    radii = Array.from({ length: rows }, (_, i) => RADIUS - i * pitch);
    room = radii.map((r) => Math.floor((Math.PI * r) / pitch) + 1);
    if (room.reduce((a, b) => a + b, 0) >= n) break;
  }
  // Each row takes its part of the units by length; what rounding leaves goes where there is room.
  const length = radii.reduce((a, b) => a + b, 0);
  const count = radii.map((r, i) => Math.min(room[i]!, Math.floor((n * r) / length)));
  for (let left = n - count.reduce((a, b) => a + b, 0), i = 0; left > 0; i = (i + 1) % count.length) {
    if (count[i]! < room[i]!) {
      count[i]!++;
      left--;
    }
  }
  let size = pitch;
  const placed: { angle: number; r: number }[] = [];
  radii.forEach((r, i) => {
    const c = count[i]!;
    for (let k = 0; k < c; k++) placed.push({ r, angle: c === 1 ? Math.PI / 2 : Math.PI * (1 - k / (c - 1)) });
    if (c > 1) size = Math.min(size, 2 * r * Math.sin(Math.PI / (c - 1) / 2));
  });
  size *= 0.78;
  placed.sort((a, b) => b.angle - a.angle || b.r - a.r);
  const cx = RADIUS + size / 2;
  const cy = RADIUS + size / 2;
  return {
    width: 2 * cx,
    height: cy + size / 2,
    cx,
    cy,
    inner: radii[radii.length - 1]! - size / 2,
    outer: RADIUS + size / 2,
    size,
    units: placed.map(({ angle, r }) => ({ x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle) })),
    boundary: (k) => (k <= 0 ? Math.PI : k >= n ? 0 : (placed[k - 1]!.angle + placed[k]!.angle) / 2),
  };
}

/** Round axis steps from zero to at least `max`, about five of them. */
export function niceTicks(max: number): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw * (1 - 1e-9))!;
  const n = Math.ceil(max / step - 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => Number((i * step).toPrecision(12)));
}

/** Which labels fit: the last one always, then leftwards, each at least `gap` from the next. */
export function labelTicks(at: readonly number[], gap: number): number[] {
  const kept: number[] = [];
  for (let i = at.length - 1; i >= 0; i--) if (!kept.length || at[kept[0]!]! - at[i]! >= gap) kept.unshift(i);
  return kept;
}

/** Moves labels apart to `gap`, as little as it takes, inside 0 to `max`. Keeps the given order. */
export function spread(at: readonly number[], gap: number, max = 100): number[] {
  const groups: { ids: number[]; start: number }[] = [];
  const place = (ids: number[]) => {
    const mean = ids.reduce((sum, id, k) => sum + at[id]! - k * gap, 0) / ids.length;
    return Math.max(0, Math.min(max - (ids.length - 1) * gap, mean));
  };
  for (const id of at.map((_, i) => i).sort((a, b) => at[a]! - at[b]!)) {
    let ids = [id];
    let start = place(ids);
    for (let prev = groups.at(-1); prev && prev.start + prev.ids.length * gap > start; prev = groups.at(-1)) {
      ids = [...prev.ids, ...ids];
      start = place(ids);
      groups.pop();
    }
    groups.push({ ids, start });
  }
  const out = [...at];
  for (const { ids, start } of groups) ids.forEach((id, k) => (out[id] = start + k * gap));
  return out;
}
