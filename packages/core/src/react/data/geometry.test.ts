import { describe, expect, test } from "vitest";
import { hemicycle, labelTicks, niceTicks, spread } from "./geometry";

describe("hemicycle", () => {
  test("places every unit once, from the left end to the right, inside the box", () => {
    for (const n of [1, 7, 60, 100, 501]) {
      const { units, width, height, size, cx, cy } = hemicycle(n);
      expect(units).toHaveLength(n);
      const angles = units.map((u) => Math.atan2(cy - u.y, u.x - cx));
      for (let i = 1; i < n; i++) expect(angles[i]!).toBeLessThanOrEqual(angles[i - 1]! + 1e-9);
      for (const u of units) {
        expect(u.x - size / 2).toBeGreaterThanOrEqual(-1e-9);
        expect(u.x + size / 2).toBeLessThanOrEqual(width + 1e-9);
        expect(u.y + size / 2).toBeLessThanOrEqual(height + 1e-9);
      }
    }
  });

  test("no two units overlap", () => {
    const { units, size } = hemicycle(150);
    for (let i = 0; i < units.length; i++)
      for (let j = i + 1; j < units.length; j++) expect(Math.hypot(units[i]!.x - units[j]!.x, units[i]!.y - units[j]!.y)).toBeGreaterThanOrEqual(size - 1e-6);
  });

  test("the boundary after n units is an angle between two neighbours", () => {
    const { boundary } = hemicycle(100);
    expect(boundary(50)).toBeCloseTo(Math.PI / 2, 1);
    expect(boundary(0)).toBe(Math.PI);
    expect(boundary(100)).toBe(0);
  });
});

describe("axes", () => {
  test("ticks are round numbers from zero to past the highest value", () => {
    expect(niceTicks(404)).toEqual([0, 100, 200, 300, 400, 500]);
    expect(niceTicks(9)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(0.8)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  test("labels keep the last one and drop any that would crowd it", () => {
    expect(labelTicks([0, 50, 97, 100], 10)).toEqual([0, 1, 3]);
    expect(labelTicks([0, 10, 20, 30, 100], 20)).toEqual([1, 3, 4]);
  });

  test("end labels move apart and stay in the box", () => {
    expect(spread([50, 51], 8)).toEqual([46.5, 54.5]);
    expect(spread([99, 20, 100], 8)).toEqual([92, 20, 100]);
  });
});
