// LiveChart (plan 3.15, batch 9).
import { cloneElement } from "react";
import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useFakeTimers } from "../../../test/react/timers";
import { barRenders } from "./chart-bar";
import { deriveChartStatus } from "./derive-chart-status";
import { type ChartPoint, LiveChart } from "./live-chart";

const T0 = Date.UTC(2026, 0, 1, 14, 0, 0);
const pts = (values: (number | null)[], start = 0): ChartPoint[] => values.map((v, i) => ({ at: T0 + (start + i) * 1000, value: v }));
const time = (d: Date) => `t${(+d - T0) / 1000}`;
const base = { yMax: 100, unit: "queries", title: "Queries", status: "live" as const, intervalSeconds: 1, formatTime: time };

describe("deriveChartStatus", () => {
  test("paused, stale after three gaps, live otherwise", () => {
    expect(deriveChartStatus(pts([1, 2]), { paused: true })).toBe("paused");
    expect(deriveChartStatus(pts([1, null, null, null]))).toBe("stale");
    expect(deriveChartStatus(pts([null, null, 3]))).toBe("live");
  });
});

describe("LiveChart", () => {
  afterEach(() => vi.useRealTimers());

  test("a group named by its summary, described by the readout; gaps and zeros", async () => {
    const { container } = render(<LiveChart {...base} points={pts([10, null, 0, 40])} />);
    const group = screen.getByRole("group", { name: /^Queries/ });
    expect(group.getAttribute("aria-label")).toBe("Queries: newest 40 queries, highest 40 in the last 4 reports");
    const readout = document.getElementById(group.getAttribute("aria-describedby") as string);
    expect(readout?.textContent).toBe("Newest: 40 queries at t3");
    expect(container.querySelectorAll(".rt-chart__slot[data-gap]")).toHaveLength(1);
    expect(container.querySelectorAll(".rt-chart__slot[data-zero]")).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  test("keyboard: arrows, Home, End and Esc move the readout and open the bar's tooltip", async () => {
    render(<LiveChart {...base} points={pts([10, null, 30])} />);
    const group = screen.getByRole("group", { name: /^Queries/ });
    const readout = () => document.getElementById(group.getAttribute("aria-describedby") as string)?.textContent;
    group.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(readout()).toBe("30 queries at t2");
    expect((await screen.findByRole("tooltip")).textContent).toContain("30 queries at t2");
    await userEvent.keyboard("{ArrowLeft}");
    expect(readout()).toBe("No report at t1");
    await userEvent.keyboard("{Home}");
    expect(readout()).toBe("10 queries at t0");
    await userEvent.keyboard("{End}");
    expect(readout()).toBe("30 queries at t2");
    await userEvent.keyboard("{Escape}");
    expect(readout()).toBe("Newest: 30 queries at t2");
  });

  test("a live region announces only the bar the keys move to", async () => {
    const { container } = render(<LiveChart {...base} points={pts([10, 20, 30])} />);
    const live = () => container.querySelector('[aria-live="polite"]')?.textContent;
    expect(live()).toBe("");
    screen.getByRole("group", { name: /^Queries/ }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(live()).toBe("30 queries at t2");
    await userEvent.keyboard("{Escape}");
    expect(live()).toBe("");
  });

  test("snapshots on the tick, and a tick re-renders only the new bar", async () => {
    const { advance } = useFakeTimers();
    const first = pts([10, 20, 30]);
    const { rerender } = render(<LiveChart {...base} points={first} />);
    barRenders.clear();
    const next = [...first, ...pts([40], 3)];
    rerender(<LiveChart {...base} points={next} />);
    expect(document.querySelectorAll(".rt-chart__slot")).toHaveLength(3);
    await advance(500);
    expect(document.querySelectorAll(".rt-chart__slot")).toHaveLength(4);
    expect([...barRenders.keys()]).toEqual([T0 + 3000]);
  });

  test("the summary label is throttled to once every 30 seconds", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveChart {...base} points={pts([10])} />);
    const label = () => screen.getByRole("group", { name: /^Queries/ }).getAttribute("aria-label");
    const before = label();
    rerender(<LiveChart {...base} points={pts([10, 50])} />);
    await advance(500);
    expect(label()).toBe(before);
    await advance(30_000);
    rerender(<LiveChart {...base} points={pts([10, 50, 60])} />);
    await advance(500);
    expect(label()).toContain("newest 60");
  });

  test("paused freezes the bars and the readout says since when", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveChart {...base} status="paused" pausedSince="14:32" points={pts([10])} />);
    rerender(<LiveChart {...base} status="paused" pausedSince="14:32" points={pts([10, 20])} />);
    await advance(500);
    expect(document.querySelectorAll(".rt-chart__slot")).toHaveLength(1);
    expect(screen.getByText("Paused since 14:32")).toBeTruthy();
  });

  test("states: loading busy, empty with the interval, error with retry", async () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(<LiveChart {...base} status="loading" points={[]} />);
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    rerender(<LiveChart {...base} status="empty" intervalSeconds={5} points={[]} />);
    expect(screen.getByText("No reports yet")).toBeTruthy();
    expect(screen.getByText("Reports arrive every 5 seconds.")).toBeTruthy();
    rerender(<LiveChart {...base} status="error" onRetry={onRetry} points={pts([5])} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("Show as table opens a table with No report for gaps", async () => {
    render(<LiveChart {...base} points={pts([10, null])} />);
    await userEvent.click(screen.getByText("Show as table"));
    const table = screen.getByRole("table", { name: "Queries" });
    expect(table.textContent).toContain("No report");
  });

  test("the table is a link by default, a button if asked, and a switch puts it in the chart's place (#390)", async () => {
    const { container, rerender } = render(<LiveChart {...base} points={pts([10, 20])} />);
    const look = () => container.querySelector(".rt-disclosure")?.getAttribute("data-look");
    expect(look()).toBe("link");
    expect(screen.queryByRole("table")).toBeNull();
    rerender(<LiveChart {...base} points={pts([10, 20])} tableControl="button" />);
    expect(look()).toBe("button");
    rerender(<LiveChart {...base} points={pts([10, 20])} tableControl="switch" />);
    expect(container.querySelector(".rt-chart__frame")).toBeTruthy();
    await userEvent.click(screen.getByRole("radio", { name: "Table" }));
    expect(screen.getByRole("table", { name: "Queries" })).toBeTruthy();
    expect(container.querySelector(".rt-chart__frame")).toBeNull();
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByRole("radio", { name: "Chart" }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  test("a switch on Table still says that the chart failed or paused (#398)", async () => {
    const onRetry = vi.fn();
    const chart = <LiveChart {...base} points={pts([10, 20])} tableControl="switch" onRetry={onRetry} />;
    const { container, rerender } = render(chart);
    await userEvent.click(screen.getByRole("radio", { name: "Table" }));
    rerender(cloneElement(chart, { status: "error" }));
    expect(screen.getByRole("alert")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(cloneElement(chart, { status: "paused", pausedSince: "12:04" }));
    expect(container.querySelector(".rt-chart__readout")?.textContent).toBe("Paused since 12:04");
    expect(screen.getByRole("table")).toBeTruthy();
  });

  test("an open table stays open when the chart loads again (#398)", async () => {
    const chart = <LiveChart {...base} points={pts([10, 20])} />;
    const { container, rerender } = render(chart);
    const details = () => container.querySelector("details")!;
    const toggle = (open: boolean) => {
      details().open = open;
      fireEvent(details(), new Event("toggle"));
    };
    toggle(true);
    expect(screen.getByRole("table")).toBeTruthy();
    rerender(cloneElement(chart, { status: "loading" }));
    rerender(chart);
    expect(details().open).toBe(true);
    expect(screen.getByRole("table")).toBeTruthy();
    toggle(false);
    expect(container.querySelector("table")).toBeNull();
  });

  test("a table opened before React started has its rows (#398)", async () => {
    const chart = <LiveChart {...base} points={pts([10, 20])} />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(chart);
    document.body.append(container);
    container.querySelector("details")!.open = true;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(chart, { container, hydrate: true });
    spy.mockRestore();
    expect(container.querySelector("table")).toBeTruthy();
    unmount();
    container.remove();
  });

  test("hover opens the tooltip, in the theme of the chart's section", async () => {
    const { container } = render(
      <section data-theme="gazette">
        <LiveChart {...base} points={pts([10, 20])} />
      </section>,
    );
    const slot = container.querySelectorAll(".rt-chart__slot")[0] as HTMLElement;
    await act(async () => {
      fireEvent.pointerEnter(slot);
    });
    expect((await screen.findByRole("tooltip")).textContent).toContain("10 queries at t0");
    expect(document.querySelector(".rt-tooltip")?.getAttribute("data-theme")).toBe("gazette");
  });

  test("a tapped bar stays in the readout after the finger lifts; Esc, blur, a tap outside or a mouse leaving clears", () => {
    const { container } = render(<LiveChart {...base} points={pts([10, 20, 30])} />);
    const group = screen.getByRole("group", { name: /^Queries/ });
    const readout = () => document.getElementById(group.getAttribute("aria-describedby") as string)?.textContent;
    const [first, second] = container.querySelectorAll(".rt-chart__slot") as NodeListOf<HTMLElement>;
    // A finger passing over the bars (a scroll) picks nothing; a tap ends with a click.
    const pass = (slot: HTMLElement) =>
      act(() => {
        fireEvent.pointerEnter(slot, { pointerType: "touch" });
        fireEvent.pointerDown(slot, { pointerType: "touch" });
        fireEvent.pointerLeave(slot, { pointerType: "touch" });
      });
    const tap = (slot: HTMLElement) => {
      pass(slot);
      act(() => {
        fireEvent.click(slot);
      });
    };
    pass(first as HTMLElement);
    expect(readout()).toBe("Newest: 30 queries at t2");
    tap(first as HTMLElement);
    expect(readout()).toBe("10 queries at t0");
    tap(second as HTMLElement);
    expect(readout()).toBe("20 queries at t1");
    act(() => {
      fireEvent.keyDown(group, { key: "Escape" });
    });
    expect(readout()).toBe("Newest: 30 queries at t2");
    tap(first as HTMLElement);
    act(() => {
      fireEvent.blur(group);
    });
    expect(readout()).toBe("Newest: 30 queries at t2");
    tap(first as HTMLElement);
    act(() => {
      fireEvent.pointerDown(document.body, { pointerType: "touch" });
    });
    expect(readout()).toBe("Newest: 30 queries at t2");
    act(() => {
      fireEvent.pointerEnter(first as HTMLElement, { pointerType: "mouse" });
    });
    expect(readout()).toBe("10 queries at t0");
    act(() => {
      fireEvent.pointerLeave(first as HTMLElement, { pointerType: "mouse" });
    });
    expect(readout()).toBe("Newest: 30 queries at t2");
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<LiveChart {...base} points={pts([1, 2])} />);
    unmount();
  });
});

describe("LiveChart, a name for the second ink (#315)", () => {
  const named = [{ at: new Date(2026, 11, 10, 14, 0, 0), value: 40, share: 0.25 }];
  const props = { title: "Queries per second", unit: "queries", points: named, yMax: 80, status: "live" as const, intervalSeconds: 1 };

  test("shareLabel gives the legend a second key and replaces \"overprint\" everywhere", async () => {
    const { container } = render(<LiveChart {...props} shareLabel="blocked" />);
    expect([...container.querySelectorAll(".rt-chart__key")].map((k) => k.textContent)).toEqual(["queries", "blocked"]);
    expect(container.querySelector(".rt-chart__readout")!.textContent).toMatch(/, 25% blocked$/);
    await userEvent.click(screen.getByText("Show as table"));
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Time", "queries", "blocked"]);
    expect(container.textContent!.toLowerCase()).not.toContain("overprint");
    await expectNoA11yViolations(container);
  });

  test("without it nothing changes", () => {
    const { container } = render(<LiveChart {...props} />);
    expect(container.querySelectorAll(".rt-chart__key")).toHaveLength(1);
    expect(container.querySelector(".rt-chart__readout")!.textContent).toMatch(/, 25% overprint$/);
  });
});
