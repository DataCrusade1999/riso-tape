// useBuildOnce (DESIGN.md 14.6, #264): server HTML is the final chart with nothing moving; a chart
// builds once, the first time it is on screen; one already seen in the server HTML never rebuilds.
// Whether anything moves (Gazette only, never under reduced motion) is the CSS's call, checked in
// test/data-motion-css.test.mjs.
import { act, render } from "@testing-library/react";
import type { JSX } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useBuildOnce } from "./use-build-once";

function Chart({ value }: { value: number }): JSX.Element {
  const build = useBuildOnce<HTMLDivElement>();
  return (
    <div {...build} data-testid="chart">
      <span data-rt-motion="grow-x" style={{ inlineSize: `${value}%` }} />
      <strong>{value}</strong>
    </div>
  );
}

type Callback = (entries: Array<{ isIntersecting: boolean }>) => void;

function mockObserver() {
  const made: Array<{ callback: Callback; disconnect: ReturnType<typeof vi.fn> }> = [];
  class Observer {
    disconnect = vi.fn();
    constructor(callback: Callback) {
      made.push({ callback, disconnect: this.disconnect });
    }
    observe() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  return made;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const state = (el: Element | null) => el?.getAttribute("data-rt-build") ?? null;

describe("useBuildOnce", () => {
  test("server HTML has the final values and no build state", () => {
    const html = renderToString(<Chart value={42} />);
    expect(html).toContain("42");
    expect(html).toContain("inline-size:42%");
    expect(html).not.toContain("data-rt-build");
  });

  test("a client mount waits until the chart is on screen, then runs once", () => {
    const made = mockObserver();
    const { getByTestId } = render(<Chart value={42} />);
    const chart = getByTestId("chart");
    expect(state(chart)).toBe("wait");
    expect(made).toHaveLength(1);

    act(() => made[0]!.callback([{ isIntersecting: false }]));
    expect(state(chart)).toBe("wait");
    act(() => made[0]!.callback([{ isIntersecting: true }]));
    expect(state(chart)).toBe("run");
    expect(made[0]!.disconnect).toHaveBeenCalled();
  });

  test("a change of data keeps the state, so the marks tween instead of building again", () => {
    const made = mockObserver();
    const { getByTestId, rerender } = render(<Chart value={42} />);
    act(() => made[0]!.callback([{ isIntersecting: true }]));
    rerender(<Chart value={64} />);
    expect(state(getByTestId("chart"))).toBe("run");
    expect(getByTestId("chart").textContent).toBe("64");
    expect(made).toHaveLength(1);
  });

  test("server HTML already on screen is not built again on hydration", async () => {
    const made = mockObserver();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 10, left: 10, bottom: 200, right: 400, width: 390, height: 190, x: 10, y: 10, toJSON: () => ({}) });
    const { container, unmount } = await expectCleanHydration(<Chart value={42} />);
    expect(state(container.querySelector('[data-testid="chart"]'))).toBe("done");
    expect(made).toHaveLength(0);
    unmount();
  });

  test("server HTML below the fold builds when it scrolls into view", async () => {
    const made = mockObserver();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 2000, left: 0, bottom: 2200, right: 400, width: 400, height: 200, x: 0, y: 2000, toJSON: () => ({}) });
    const { container, unmount } = await expectCleanHydration(<Chart value={42} />);
    const chart = container.querySelector('[data-testid="chart"]');
    expect(state(chart)).toBe("wait");
    act(() => made[0]!.callback([{ isIntersecting: true }]));
    expect(state(chart)).toBe("run");
    unmount();
  });

  test("without IntersectionObserver the chart shows its final state", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const { getByTestId } = render(<Chart value={42} />);
    expect(state(getByTestId("chart"))).toBe("done");
  });
});
