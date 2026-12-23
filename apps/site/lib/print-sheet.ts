import { tokens } from "@datacrusade1999/riso-tape/tokens";

const [W, H] = [620, 520];
const PITCH = 13;

/** One ink of a halftone: dots on a turned grid, from nothing to touching. `shade` is 0 to 1 at a point. */
function screen(ink: string, degrees: number, shade: (x: number, y: number) => number): string {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const reach = Math.ceil(Math.hypot(W, H) / PITCH);
  // A dot is a line of no length with a round end, so dots of one width share a path and the file stays small.
  const widths = new Map<number, string>();
  for (let u = -reach; u < reach; u++) {
    for (let v = -reach; v < reach; v++) {
      const [x, y] = [Math.round((u * cos - v * sin) * PITCH), Math.round((u * sin + v * cos) * PITCH)];
      if (x < -PITCH || y < -PITCH || x > W + PITCH || y > H + PITCH) continue;
      const width = Math.round(Math.min(1, Math.max(0, shade(x, y))) * PITCH * 1.36 * 2) / 2;
      if (width > 1) widths.set(width, `${widths.get(width) ?? ""}M${x} ${y}h0`);
    }
  }
  return `<g stroke="${ink}" stroke-linecap="round" style="mix-blend-mode:multiply">${[...widths].map(([width, d]) => `<path stroke-width="${width}" d="${d}"/>`).join("")}</g>`;
}

const mark = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="8"/><path d="M${x - 14} ${y}h28M${x} ${y - 14}v28"/>`;

/** Overprint's hero (board W8): a sheet off the drum, blue fading down it, a pink sun over the blue, and register marks. */
export function printSheet(): string {
  const { ink, paper } = tokens;
  const blue = screen(ink.blue, 15, (x, y) => 1.05 - y / H - 0.15 * Math.sin(x / 90));
  const pink = screen(ink.pink, 75, (x, y) => {
    const out = Math.hypot(x - W * 0.62, y - H * 0.56) / (H * 0.42);
    return out > 1 ? 0 : 1.15 - out * 0.75;
  });
  const marks = [mark(24, 24), mark(W - 24, 24), mark(24, H - 24), mark(W - 24, H - 24)].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none"><path fill="${paper.base}" d="M0 0h${W}v${H}H0z"/>${blue}${pink}<g stroke="${ink.navy}" stroke-width="2">${marks}</g></svg>`;
}
