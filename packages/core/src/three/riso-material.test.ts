import { Color, DoubleSide, FrontSide, MultiplyBlending, NormalBlending, type WebGLRenderer } from "three";
import { describe, expect, test } from "vitest";
import tokens from "../../dist/tokens.json" with { type: "json" };
import { RISO_DEFAULT_DOT, RISO_DEFAULT_INK, RisoMaterial } from "./riso-material";


describe("defaults", () => {
  test("match the tokens: ink.blue and dither.shader.cell", () => {
    expect(RISO_DEFAULT_INK).toBe(tokens.ink.blue.$value.hex.toLowerCase());
    expect(`${RISO_DEFAULT_DOT}px`).toBe(`${tokens.dither.shader.cell.$value.value}${tokens.dither.shader.cell.$value.unit}`);
  });

  test("a bare material prints solid token blue, lit by the scene, 6px cells", () => {
    const m = new RisoMaterial();
    expect(m.ink.getHexString()).toBe(RISO_DEFAULT_INK.slice(1));
    expect(m.shade).toBeNull();
    expect(m.uniforms.uShadeOwn!.value).toBe(0);
    expect(m.dot).toBe(6);
    expect(m.tone).toBeNull();
    expect(m.density).toBe(1);
    expect(m.halftone).toBe(false);
    expect(m.multiply).toBe(false);
    expect(m.blending).toBe(NormalBlending);
    expect(m.transparent).toBe(false);
    expect(m.side).toBe(FrontSide);
    expect(m.offset.toArray()).toEqual([0, 0]);
    expect(m.lightDirection.length()).toBeCloseTo(1);
  });
});

describe("parameters", () => {
  test("reach the uniforms", () => {
    const m = new RisoMaterial({
      ink: "#ff48b0",
      shade: "#1d2340",
      halftone: true,
      tone: 0.3,
      density: 1.9,
      offset: [2.5, -2.5],
      dot: 2,
      lightDirection: [0, 0, 5],
      side: DoubleSide,
    });
    expect(m.uniforms.uInk!.value.getHexString()).toBe("ff48b0");
    expect(m.uniforms.uShade!.value.getHexString()).toBe("1d2340");
    expect(m.uniforms.uShadeOwn!.value).toBe(1);
    expect(m.shade?.getHexString()).toBe("1d2340");
    expect(m.uniforms.uHalftone!.value).toBe(1);
    expect(m.uniforms.uTone!.value).toBe(0.3);
    expect(m.uniforms.uDensity!.value).toBe(1.9);
    expect(m.uniforms.uOffsetPx!.value.toArray()).toEqual([2.5, -2.5]);
    expect(m.uniforms.uDot!.value).toBe(2);
    expect(m.uniforms.uLightDir!.value.toArray()).toEqual([0, 0, 1]);
    expect(m.side).toBe(DoubleSide);
  });

  test("multiply overprints with premultiplied multiply blending", () => {
    const m = new RisoMaterial({ multiply: true });
    expect(m.blending).toBe(MultiplyBlending);
    expect(m.transparent).toBe(true);
    expect(m.premultipliedAlpha).toBe(true);
  });
});

describe("properties, as R3F sets them", () => {
  test("colours and vectors change in place, so R3F's set/fromArray path works", () => {
    const m = new RisoMaterial();
    const ink = m.ink;
    m.ink.set("#ff48b0");
    m.offset.fromArray([4, -3]);
    expect(m.ink).toBe(ink);
    expect(m.uniforms.uInk!.value.getHexString()).toBe("ff48b0");
    expect(m.uniforms.uOffsetPx!.value.toArray()).toEqual([4, -3]);
  });

  test("an ink-only update keeps the shade dots on the ink, as with the constructor (R3F builds with no args)", () => {
    const m = new RisoMaterial();
    m.ink.set("#ff48b0");
    expect(m.shade).toBeNull();
    expect(m.uniforms.uShadeOwn!.value).toBe(0);
  });

  test("shade is assigned, and null makes it follow the ink again", () => {
    const m = new RisoMaterial({ ink: "#ff48b0" });
    m.shade = "#1d2340";
    expect(m.shade?.getHexString()).toBe("1d2340");
    expect(m.uniforms.uShadeOwn!.value).toBe(1);
    m.shade?.set("#0078bf");
    expect(m.uniforms.uShade!.value.getHexString()).toBe("0078bf");
    m.shade = null;
    expect(m.shade).toBeNull();
    expect(m.uniforms.uShadeOwn!.value).toBe(0);
  });

  test("scalar and boolean setters write the uniforms and blending", () => {
    const m = new RisoMaterial();
    const version = m.version;
    m.multiply = true;
    expect(m.blending).toBe(MultiplyBlending);
    expect(m.version).toBeGreaterThan(version);
    m.multiply = false;
    expect(m.blending).toBe(NormalBlending);
    expect(m.transparent).toBe(false);
    m.halftone = true;
    expect(m.uniforms.uHalftone!.value).toBe(1);
    m.tone = 0.4;
    expect(m.uniforms.uTone!.value).toBe(0.4);
    m.tone = null;
    expect(m.uniforms.uTone!.value).toBe(-1);
    m.density = 2;
    m.dot = 3;
    expect(m.uniforms.uDensity!.value).toBe(2);
    expect(m.uniforms.uDot!.value).toBe(3);
  });

  test("clone keeps the values and owns its own uniforms", () => {
    const m = new RisoMaterial({ ink: "#ff48b0", shade: "#1d2340", multiply: true, dot: 3 });
    const c = m.clone();
    expect(c.shade?.getHexString()).toBe("1d2340");
    expect(c).toBeInstanceOf(RisoMaterial);
    expect(c.ink.getHexString()).toBe("ff48b0");
    expect(c.multiply).toBe(true);
    expect(c.dot).toBe(3);
    c.ink.set(new Color("#0078bf"));
    expect(m.ink.getHexString()).toBe("ff48b0");
  });
});

test("onBeforeRender reads the viewport and pixel ratio", () => {
  const m = new RisoMaterial();
  const renderer = {
    getViewport: (v: { set: (x: number, y: number, z: number, w: number) => void }) => v.set(0, 0, 640, 0),
    getPixelRatio: () => 1.5,
  } as unknown as WebGLRenderer;
  m.onBeforeRender(renderer);
  expect(m.uniforms.uViewport!.value.toArray()).toEqual([640, 1]);
  expect(m.uniforms.uDpr!.value).toBe(1.5);
});
