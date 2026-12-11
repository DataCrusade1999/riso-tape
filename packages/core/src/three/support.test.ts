import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { canRender3D } from "./support";

// A desktop that passes every check; each test turns one off.
let media: Record<string, boolean>;
let webgl2: boolean;

beforeEach(() => {
  media = {
    "(min-width: 900px)": true,
    "(pointer: fine)": true,
    "(hover: hover)": true,
    "(prefers-reduced-motion: reduce)": false,
  };
  webgl2 = true;
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: media[q] ?? false, media: q }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((type: string) =>
    type === "webgl2" && webgl2 ? { getExtension: () => ({ loseContext: () => {} }) } : null) as never);
  Object.defineProperty(navigator, "hardwareConcurrency", { value: 8, configurable: true });
  Object.defineProperty(navigator, "deviceMemory", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "connection", { value: undefined, configurable: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("passes on a capable desktop", () => {
  expect(canRender3D()).toBe(true);
});

describe("fails", () => {
  test.each([
    ["narrower than 900px", "(min-width: 900px)", false],
    ["a coarse pointer", "(pointer: fine)", false],
    ["no hover", "(hover: hover)", false],
    ["reduced motion", "(prefers-reduced-motion: reduce)", true],
  ])("with %s", (_, query, value) => {
    media[query] = value;
    expect(canRender3D()).toBe(false);
  });

  test("with Save-Data", () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
    expect(canRender3D()).toBe(false);
  });

  test("with under 4 GB reported", () => {
    Object.defineProperty(navigator, "deviceMemory", { value: 2, configurable: true });
    expect(canRender3D()).toBe(false);
  });

  test("with under 4 cores", () => {
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 2, configurable: true });
    expect(canRender3D()).toBe(false);
  });

  test("without WebGL2", () => {
    webgl2 = false;
    expect(canRender3D()).toBe(false);
  });

  test("when creating the context throws", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(canRender3D()).toBe(false);
  });
});

test("memory is checked only when reported", () => {
  Object.defineProperty(navigator, "deviceMemory", { value: 4, configurable: true });
  expect(canRender3D()).toBe(true);
});

test("minWidth replaces the 900px default", () => {
  media = { ...media, "(min-width: 900px)": false, "(min-width: 600px)": true };
  expect(canRender3D()).toBe(false);
  expect(canRender3D({ minWidth: 600 })).toBe(true);
});

test("skips WebGL when an earlier check fails", () => {
  media["(pointer: fine)"] = false;
  const spy = vi.mocked(HTMLCanvasElement.prototype.getContext);
  spy.mockClear();
  canRender3D();
  expect(spy).not.toHaveBeenCalled();
});

test("false without matchMedia (server, old runtimes)", () => {
  vi.stubGlobal("matchMedia", undefined);
  expect(canRender3D()).toBe(false);
});
