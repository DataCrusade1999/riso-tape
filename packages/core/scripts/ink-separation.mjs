// How far apart the data inks are (DESIGN.md 14.3), as OKLab distance ×100: with full colour
// vision, and with red-green colour blindness simulated by the Machado, Oliveira and Fernandes
// (2009) transforms at full severity (protan and deutan; the lower of the two counts). Colours mix
// and convert in linear-light sRGB.

const MACHADO = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

/** #rrggbb to linear-light [r, g, b] in 0..1. */
export function linear(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`Not a #rrggbb colour: ${hex}`);
  return [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
}

/** Linear-light sRGB to OKLab (Björn Ottosson's matrices). */
export function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const simulate = (rgb, kind) =>
  MACHADO[kind].map((row) => Math.min(1, Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])));

/** OKLab distance ×100 between two linear-light colours; `kind` simulates protan or deutan vision. */
export function distance(a, b, kind) {
  const [p, q] = [a, b].map((c) => oklab(kind ? simulate(c, kind) : c));
  return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** The lower of the protan and deutan distances. */
export const redGreen = (a, b) => Math.min(distance(a, b, "protan"), distance(a, b, "deutan"));

/** A screen averaged over a mark: `ink` covering `coverage` (0..1) of `paper`, in linear light. */
export const screen = (ink, paper, coverage) => ink.map((c, i) => c * coverage + paper[i] * (1 - coverage));

/**
 * The worst pair of a list of named hex inks, with full vision and with red-green colour blindness:
 * { normal: { value, pair }, redGreen: { value, pair } }.
 */
export function worstPairs(inks) {
  const entries = Object.entries(inks).map(([name, hex]) => [name, linear(hex)]);
  const worst = { normal: { value: Infinity, pair: [] }, redGreen: { value: Infinity, pair: [] } };
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [[a, ca], [b, cb]] = [entries[i], entries[j]];
      const n = distance(ca, cb);
      const r = redGreen(ca, cb);
      if (n < worst.normal.value) worst.normal = { value: n, pair: [a, b] };
      if (r < worst.redGreen.value) worst.redGreen = { value: r, pair: [a, b] };
    }
  }
  return worst;
}
