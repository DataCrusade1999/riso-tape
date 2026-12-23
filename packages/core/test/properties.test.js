// Property-based tests (fast-check) for the maths the contrast gate and the token
// build rely on. A .js file on purpose: OpenSSF Scorecard's Fuzzing check looks for
// fast-check imports in .js/.ts files, not .mjs (#44).
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { luminance, parseHex, ratio } from "../scripts/contrast.mjs";
import { PREFIX, resolveValue, varName } from "../scripts/tokens-lib.mjs";

const channel = fc.integer({ min: 0, max: 255 });
const rgb = fc.tuple(channel, channel, channel);
const toHex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");

describe("parseHex", () => {
  it("round-trips every #rrggbb, in either case", async () => {
    await fc.assert(
      fc.property(rgb, fc.boolean(), (c, upper) => {
        const hex = upper ? toHex(c).toUpperCase() : toHex(c);
        expect(parseHex(hex)).toEqual(c);
      }),
    );
  });

  it("rejects anything that is not #rrggbb", async () => {
    await fc.assert(
      fc.property(
        fc.string().filter((s) => !/^#[0-9a-f]{6}$/i.test(s)),
        (s) => {
          expect(() => parseHex(s)).toThrow(/Not a #rrggbb colour/);
        },
      ),
    );
  });
});

describe("luminance", () => {
  it("stays in [0, 1]", async () => {
    await fc.assert(
      fc.property(rgb, (c) => {
        const l = luminance(c);
        expect(l).toBeGreaterThanOrEqual(0);
        expect(l).toBeLessThanOrEqual(1);
      }),
    );
  });

  it("never falls when one channel rises", async () => {
    await fc.assert(
      fc.property(rgb, fc.integer({ min: 0, max: 2 }), channel, (c, i, v) => {
        const lighter = [...c];
        lighter[i] = Math.max(c[i], v);
        expect(luminance(lighter)).toBeGreaterThanOrEqual(luminance(c));
      }),
    );
  });
});

describe("ratio", () => {
  it("is symmetric and stays in [1, 21]", async () => {
    await fc.assert(
      fc.property(rgb, rgb, (a, b) => {
        const r = ratio(a, b);
        expect(ratio(b, a)).toBe(r);
        expect(r).toBeGreaterThanOrEqual(1);
        expect(r).toBeLessThanOrEqual(21 + 1e-9);
      }),
    );
  });

  it("is 1 for a colour against itself", async () => {
    await fc.assert(
      fc.property(rgb, (c) => {
        expect(ratio(c, c)).toBe(1);
      }),
    );
  });

  it("is 21 for black on white", () => {
    expect(ratio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 10);
  });
});

describe("resolveValue", () => {
  // A chain t0 -> t1 -> ... -> tn of {alias} tokens ending in a concrete value.
  const chain = fc.tuple(fc.integer({ min: 0, max: 12 }), fc.string({ minLength: 1 }).filter((s) => !s.includes("{")));
  const build = (n, end) => {
    const g = {};
    for (let i = 0; i < n; i++) g[`t${i}`] = { $value: `{g.t${i + 1}}` };
    g[`t${n}`] = { $value: end };
    return { g };
  };

  it("follows an alias chain to its concrete value", async () => {
    await fc.assert(
      fc.property(chain, ([n, end]) => {
        expect(resolveValue(build(n, end), "g.t0")).toBe(end);
      }),
    );
  });

  it("throws on a cycle", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), (n) => {
        const tree = build(n, "x");
        tree.g[`t${n}`] = { $value: "{g.t0}" };
        expect(() => resolveValue(tree, "g.t0")).toThrow(/Alias cycle/);
      }),
    );
  });
});

describe("varName", () => {
  const segment = fc.stringMatching(/^[a-z][a-z0-9]{0,8}$/);

  it("gives a colour role the same name in light and dark", async () => {
    await fc.assert(
      fc.property(fc.array(segment, { minLength: 1, maxLength: 4 }), (rest) => {
        const name = varName(["color", "light", ...rest]);
        expect(varName(["color", "dark", ...rest])).toBe(name);
        expect(name).toBe(PREFIX + ["color", ...rest].join("-"));
      }),
    );
  });
});
