import { describe, expect, it } from "vitest";
import { readKit } from "./kit.mjs";
import { findTips } from "./tips";

const kit = readKit();
const tips = (code: string, theme: "overprint" | "bands" | "gazette" = "overprint") => findTips(code, kit, theme).map((tip) => [tip.line, code.slice(tip.from, tip.to), tip.text] as const);

describe("findTips", () => {
  it("points at pink text, straight or through other variables, and leaves a pink fill alone", () => {
    const [tip, ...rest] = tips('const a = (\n  <h2 style={{ color: "var(--rt-ink-pink)", background: "var(--rt-ink-pink)" }}>A</h2>\n);');
    expect(rest).toEqual([]);
    expect(tip).toEqual([2, '"var(--rt-ink-pink)"', expect.stringContaining("Pink never carries text")]);
    expect(tips('const css = `.a { color: #FF48B0; }`;')).toHaveLength(1);
    expect(tips("// color: var(--rt-ink-pink)\n/* color: var(--rt-ink-pink) */")).toEqual([]);
  });

  it("says when a variable is not there, with the nearest one, once it is written out", () => {
    expect(tips('const s = { gap: "var(--rt-space-17)" };')).toEqual([[1, "--rt-space-17", expect.stringMatching(/no `--rt-space-17`\. Did you mean `--rt-space-1\d?`/)]]);
    expect(tips('const s = { gap: "var(--rt-space-1" };')).toEqual([]);
    expect(tips('const s = { "--rt-mine": "4px", gap: "var(--rt-mine)" };')).toEqual([]);
  });

  it.each(['"#2e9e4f"', '"green"', '"1px solid #0a0"'])("finds green %s in Overprint only", (colour) => {
    expect(tips(`const s = { border: ${colour} };`)[0]?.[2]).toContain("no green");
    expect(tips(`const s = { border: ${colour} };`, "bands")).toEqual([]);
  });

  it("does not take a blue, a grey or a link for green", () => {
    expect(tips('const s = { a: "#0078bf", b: "#eeeeee", c: "#1d2340" }; const l = <a href="#main">greenhouse</a>;')).toEqual([]);
  });

  it("finds a display face under 40px, and not a big one", () => {
    const face = "--rt-font-family-tilt-warp";
    expect(kit.variables[face]).toBeDefined();
    expect(tips(`const s = { fontFamily: "var(${face})", fontSize: 24 };`)[0]?.[1]).toBe("fontSize: 24");
    expect(tips(`const s = { fontFamily: "var(${face})", fontSize: "2rem" };`)).toHaveLength(1);
    expect(tips(`const s = { fontFamily: "var(${face})", fontSize: 40 };`)).toEqual([]);
    expect(tips('const s = { fontFamily: "var(--rt-font-family-text)", fontSize: 24 };')).toEqual([]);
  });

  it("finds blur, a soft shadow and a gradient, and not a hard shadow or a stripe", () => {
    expect(tips('const s = { filter: "blur(4px)" };')[0]?.[1]).toBe("blur");
    expect(tips('const s = { boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)" };')).toHaveLength(1);
    expect(tips('const s = { boxShadow: "4px 4px 0 var(--rt-ink-blue), 8px 8px 0 #1d2340" };')).toEqual([]);
    expect(tips('const s = { background: "linear-gradient(red, blue)" };')[0]?.[1]).toBe("linear-gradient");
    expect(tips('const s = { background: "repeating-linear-gradient(red 0 4px, blue 4px 8px)" };')).toEqual([]);
  });
});
