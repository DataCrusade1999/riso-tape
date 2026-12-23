// The shared data inks (DESIGN.md 14.3) stay easy to tell apart, and every data fill has a gated label ink.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { distance, linear, oklab, redGreen, screen, worstPairs } from "../scripts/ink-separation.mjs";
import { loadTokens, resolveValue } from "../scripts/tokens-lib.mjs";

const PKG = fileURLToPath(new URL("..", import.meta.url));
const tree = loadTokens();
const names = (group) => Object.keys(group).filter((k) => !k.startsWith("$"));
const inks = Object.fromEntries(names(tree.data.ink).map((n) => [n, resolveValue(tree, `data.ink.${n}`)]));
const round1 = (n) => Math.round(n * 10) / 10;
const section = (() => {
  const md = readFileSync(join(PKG, "../../DESIGN.md"), "utf8");
  return md.slice(md.indexOf("### 14.3 Data inks"), md.indexOf("### 14.4"));
})();

describe("ink separation", () => {
  const worst = worstPairs(inks);

  it("keeps eight inks in slot order", () => {
    expect(names(tree.data.ink)).toEqual(["saffron", "sky", "red", "green", "yellow", "maroon", "indigo", "violet"]);
  });

  it("keeps every pair at 15 or more with full colour vision and 8 or more with red-green colour blindness", () => {
    expect(worst.normal.value, worst.normal.pair.join(" and ")).toBeGreaterThanOrEqual(15);
    expect(worst.redGreen.value, worst.redGreen.pair.join(" and ")).toBeGreaterThanOrEqual(8);
  });

  it("matches the worst pairs DESIGN.md 14.3 prints", () => {
    const printed = section.match(/Worst of the 28 ink pairs: (\d+\.\d) with red-green colour blindness .* and (\d+\.\d) with full colour vision/);
    expect(printed, "14.3 states the worst pairs").not.toBeNull();
    expect(round1(worst.redGreen.value)).toBe(Number(printed[1]));
    expect(round1(worst.normal.value)).toBe(Number(printed[2]));
    expect(worst.redGreen.pair).toEqual(["saffron", "green"]);
  });

  it("keeps Other, carbon dots on raised paper, at least 14.3 from every solid", () => {
    const pitch = Number.parseFloat(resolveValue(tree, "pattern.pitch"));
    const radius = Number.parseFloat(resolveValue(tree, "pattern.dot.other-radius"));
    const other = screen(linear(resolveValue(tree, "gazette.carbon")), linear(resolveValue(tree, "gazette.raised")), (Math.PI * radius ** 2) / pitch ** 2);
    for (const [name, hex] of Object.entries(inks)) {
      const ink = linear(hex);
      expect(round1(Math.min(distance(other, ink), redGreen(other, ink))), name).toBeGreaterThanOrEqual(14.3);
    }
  });

  it("fails an ink moved onto another", () => {
    const clash = { ...inks, green: "#E26A1E" };
    expect(worstPairs(clash).redGreen.value).toBeLessThan(8);
    expect(worstPairs(clash).redGreen.pair).toEqual(["saffron", "green"]);
  });
});

// The ground rule (DESIGN.md 14.2): a page is never mistaken for an ink.
describe("Gazette's pages and the inks", () => {
  const hue = (hex) => {
    const [, a, b] = oklab(linear(hex));
    return (Math.atan2(b, a) * 180) / Math.PI;
  };
  const options = (group) => names(group.option);
  const light = ["ground.gazette.surface", ...options(tree.gazette.page).map((n) => `gazette.page.option.${n}`)];
  const dark = ["gazette.night.ground", ...options(tree.gazette.night).map((n) => `gazette.night.option.${n}.ground`)];

  it.each(light)("keeps %s at least 6° of hue from every ink", (page) => {
    for (const [name, hex] of Object.entries(inks)) {
      const apart = Math.abs(hue(resolveValue(tree, page)) - hue(hex));
      expect(Math.round(Math.min(apart, 360 - apart)), name).toBeGreaterThanOrEqual(6);
    }
  });

  it.each(dark)("keeps %s at least 7.1 from every ink", (page) => {
    for (const [name, hex] of Object.entries(inks)) expect(round1(distance(linear(resolveValue(tree, page)), linear(hex))), name).toBeGreaterThanOrEqual(7.1);
  });
});

describe("label inks on the data fills", () => {
  const pairs = JSON.parse(readFileSync(join(PKG, "contrast-pairs.json"), "utf8"));
  const plain = (p) => typeof p.fg === "string" && typeof p.bg === "string"; // not screens or ground roles
  const gated = new Set(pairs.filter((p) => plain(p) && !p.banned && p.min >= 4.5).map((p) => `${resolveValue(tree, p.fg)} on ${resolveValue(tree, p.bg)}`));

  it("gives every fill in every shipped theme a label ink with a gated pair", () => {
    for (const theme of ["light", "bands", "gazette"]) {
      const roles = tree.color[theme].data;
      const fills = names(roles).filter((r) => !r.startsWith("on-"));
      expect(fills, theme).toHaveLength(18);
      for (const fill of fills) {
        const pair = `${resolveValue(tree, `color.${theme}.data.on-${fill}`)} on ${resolveValue(tree, `color.${theme}.data.${fill}`)}`;
        expect(gated.has(pair), `${theme} ${fill}: ${pair}`).toBe(true);
      }
    }
  });

  it("covers every row of the DESIGN.md 14.3 label table, with the printed ratios", () => {
    const byId = new Map(pairs.map((p) => [p.id, p]));
    let rows = 0;
    for (const line of section.split("\n")) {
      const cells = line.split("|").map((c) => c.trim());
      if (cells.length < 4 || !/^\d+\.\d+$/.test(cells[2])) continue;
      rows++;
      const pair = byId.get(`data: ${cells[1]}`);
      expect(pair, `no pair for data row "${cells[1]}"`).toBeDefined();
      expect(pair.spec, cells[1]).toBe(Number(cells[2]));
    }
    expect(rows).toBe(pairs.filter((p) => p.theme === "data").length);
  });
});
