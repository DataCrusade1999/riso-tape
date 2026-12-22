// LiveLog (plan 3.16, batch 5): one DOM update per tick, freeze on hover, focus and pause,
// Catch up, row counts, announcements, reduced-motion tick, states, axe and SSR.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { setMedia } from "../../../test/react/media";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useFakeTimers } from "../../../test/react/timers";
import { type LogEntry, LiveLog, type LogRow } from "./live-log";

const T0 = new Date(2026, 11, 10, 14, 2, 3).getTime();
const make = (n: number, from = 0): LogEntry[] =>
  Array.from({ length: n }, (_, i) => {
    const k = from + n - 1 - i; // newest first
    return { id: `e${k}`, at: T0 + k * 1000, source: `host-${k % 3}`, domain: `d${k}.example.com`, result: (["allowed", "cached", "blocked"] as const)[k % 3]! };
  });

const rows = () => Array.from(document.querySelectorAll(".rt-log__row"));
const firstDomain = () => rows()[0]?.querySelector(".rt-log__domain")?.textContent;

describe("LiveLog", () => {
  test("structure: role=log with aria-live off around a ul; row parts and result words", () => {
    render(<LiveLog label="Queries" entries={make(3)} />);
    const log = screen.getByRole("log", { name: "Queries" });
    expect(log.getAttribute("aria-live")).toBe("off");
    expect(log.querySelector("ul")).not.toBeNull();
    const [r] = rows();
    expect(r!.querySelector(".rt-log__time")?.textContent).toBe("14:02:05");
    expect(r!.querySelector(".rt-log__result")?.textContent).toBe("Blocked");
    expect(r!.querySelector(".rt-log__mark")?.getAttribute("aria-hidden")).toBe("true");
  });

  test("an invalid timestamp shows a dash row instead of throwing", () => {
    const entries = [{ ...make(1)[0]!, id: "bad", at: Number.NaN }, ...make(2)];
    render(<LiveLog label="Queries" entries={entries} />);
    const time = rows()[0]!.querySelector(".rt-log__time")!;
    expect(time.textContent).toBe("--:--:--");
    expect(time.hasAttribute("datetime")).toBe(false);
    expect(rows()[1]!.querySelector(".rt-log__time")?.getAttribute("datetime")).toMatch(/^\d{4}-/);
  });

  test("100 entries arriving within one tick give one DOM update", async () => {
    const { advance } = useFakeTimers();
    let entries = make(5);
    const { rerender } = render(<LiveLog label="Queries" entries={entries} />);
    const list = document.querySelector(".rt-log__list")!;
    const mutations: MutationRecord[][] = [];
    const observer = new MutationObserver((m) => mutations.push(m));
    observer.observe(list, { childList: true });
    for (let i = 0; i < 100; i++) {
      entries = [...make(1, 5 + i), ...entries];
      rerender(<LiveLog label="Queries" entries={entries} />);
    }
    await act(async () => {}); // flush observer callbacks for the rerenders
    expect(mutations).toHaveLength(0);
    await advance(500);
    observer.disconnect();
    expect(mutations).toHaveLength(1);
    expect(rows()).toHaveLength(12);
    expect(firstDomain()).toBe("d104.example.com");
  });

  test("12 rows on desktop, 8 at 600px and below", () => {
    render(<LiveLog label="Queries" entries={make(20)} />);
    expect(rows()).toHaveLength(12);
  });

  test("8 rows on a phone", () => {
    setMedia("(max-width: 600px)", true);
    render(<LiveLog label="Queries" entries={make(20)} />);
    expect(rows()).toHaveLength(8);
  });

  test("hover freezes the list, shows the waiting bar, and Catch up applies", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveLog label="Queries" entries={make(5)} />);
    fireEvent.pointerEnter(screen.getByRole("log"));
    rerender(<LiveLog label="Queries" entries={make(8)} />);
    await advance(500);
    expect(firstDomain()).toBe("d4.example.com");
    expect(screen.getByText("Paused while you read. 3 new.")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Catch up" }));
    expect(firstDomain()).toBe("d7.example.com");
    expect(screen.queryByText(/new\.$/)).toBeNull();
  });

  test("focus inside freezes too; leaving resumes on the next tick", async () => {
    const { advance } = useFakeTimers();
    setMedia("(max-width: 600px)", true); // the domain toggle is the focusable part of a row
    const { rerender } = render(<LiveLog label="Queries" entries={make(2)} />);
    const toggle = rows()[0]!.querySelector("button")!;
    act(() => toggle.focus());
    rerender(<LiveLog label="Queries" entries={make(4)} />);
    await advance(1000);
    expect(firstDomain()).toBe("d1.example.com");
    act(() => toggle.blur());
    await advance(1000);
    expect(firstDomain()).toBe("d3.example.com");
  });

  test("Catch up from the keyboard moves focus to Pause, and leaving the log resumes", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveLog label="Queries" entries={make(2)} />);
    fireEvent.pointerEnter(screen.getByRole("log"));
    rerender(<LiveLog label="Queries" entries={make(4)} />);
    await advance(1000);
    const catchUp = screen.getByRole("button", { name: "Catch up" });
    act(() => catchUp.focus());
    fireEvent.pointerLeave(screen.getByRole("log"));
    fireEvent.click(catchUp);
    const pause = screen.getByRole("button", { name: "Pause" });
    expect(document.activeElement).toBe(pause);
    expect(firstDomain()).toBe("d3.example.com");
    act(() => pause.blur());
    rerender(<LiveLog label="Queries" entries={make(6)} />);
    await advance(1000);
    expect(firstDomain()).toBe("d5.example.com");
  });

  test("a smaller maxRows trims the rows at once", () => {
    const { rerender } = render(<LiveLog label="Queries" entries={make(20)} />);
    expect(rows()).toHaveLength(12);
    rerender(<LiveLog label="Queries" entries={make(20)} maxRows={5} />);
    expect(rows()).toHaveLength(5);
  });

  test("consumer pointer and focus handlers still run", () => {
    const calls: string[] = [];
    setMedia("(max-width: 600px)", true);
    render(
      <LiveLog
        label="Queries"
        entries={make(2)}
        onPointerEnter={() => calls.push("enter")}
        onPointerLeave={() => calls.push("leave")}
        onFocus={() => calls.push("focus")}
        onBlur={() => calls.push("blur")}
      />,
    );
    const root = screen.getByRole("log").parentElement!;
    fireEvent.pointerEnter(root);
    fireEvent.pointerLeave(root);
    const toggle = rows()[0]!.querySelector("button")!;
    act(() => toggle.focus());
    act(() => toggle.blur());
    expect(calls).toEqual(["enter", "leave", "focus", "blur"]);
  });

  test("the Pause toggle freezes the list and says Resume", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveLog label="Queries" entries={make(2)} />);
    const pause = screen.getByRole("button", { name: "Pause" });
    expect(pause.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "Resume" }).getAttribute("aria-pressed")).toBe("true");
    rerender(<LiveLog label="Queries" entries={make(3)} />);
    await advance(500);
    expect(firstDomain()).toBe("d1.example.com");
    expect(screen.getByText("Paused. 1 new.")).toBeDefined();
  });

  test("announces a summary at most every 10 seconds, never while paused", async () => {
    const { advance } = useFakeTimers();
    let n = 1;
    const { rerender } = render(<LiveLog label="Queries" entries={make(n)} />);
    const region = screen.getByRole("status");
    const push = async (k: number) => {
      n += k;
      rerender(<LiveLog label="Queries" entries={make(n)} />);
      await advance(500);
      await advance(100); // the region is refilled 50ms after it is cleared
    };
    await push(2);
    expect(region.textContent).toBe("2 new queries");
    await push(1);
    await push(1);
    expect(region.textContent).toBe("2 new queries");
    // The two held back by the throttle are flushed by a trailing timer, not lost; the region
    // is cleared first, so the same words are announced again.
    // The last announcement was 1.3s ago: the trailing timer fires at 10s, clears the region,
    // and refills it 50ms later, so the same words still change it.
    await advance(8_720);
    expect(region.textContent).toBe("");
    await advance(100);
    expect(region.textContent).toBe("2 new queries");
  });

  test("the announcement counts every new entry, not only the ones that fit", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveLog label="Queries" entries={make(1)} maxRows={5} />);
    rerender(<LiveLog label="Queries" entries={make(101)} maxRows={5} />);
    await advance(500);
    await advance(100);
    expect(screen.getByRole("status").textContent).toBe("100 new queries");
  });

  test("a changed window is applied even when the newest entry and the count are the same", async () => {
    const { advance } = useFakeTimers();
    const [a, b] = make(2);
    const c: LogEntry = { ...b!, id: "c", domain: "c.example.com" };
    const { rerender } = render(<LiveLog label="Queries" entries={[a!, b!]} />);
    rerender(<LiveLog label="Queries" entries={[a!, c]} />);
    await advance(500);
    expect(rows()[1]?.querySelector(".rt-log__domain")?.textContent).toBe("c.example.com");
  });

  test("moving from the list to Catch up keeps the freeze and the button; Catch up is announced", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveLog label="Queries" entries={make(5)} />);
    fireEvent.pointerEnter(screen.getByRole("log"));
    rerender(<LiveLog label="Queries" entries={make(8)} />);
    await advance(500);
    fireEvent.pointerLeave(screen.getByRole("log"), { relatedTarget: screen.getByRole("button", { name: "Catch up" }) });
    await advance(500);
    fireEvent.click(screen.getByRole("button", { name: "Catch up" }));
    await advance(100);
    expect(firstDomain()).toBe("d7.example.com");
    expect(screen.getByRole("status").textContent).toBe("3 new queries");
  });

  test("reduced motion: the tick is 5 seconds", async () => {
    const { advance } = useFakeTimers();
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { rerender } = render(<LiveLog label="Queries" entries={make(1)} />);
    rerender(<LiveLog label="Queries" entries={make(2)} />);
    await advance(4900);
    expect(firstDomain()).toBe("d0.example.com");
    await advance(100);
    expect(firstDomain()).toBe("d1.example.com");
  });

  test("new rows are marked for the slide-in; the first fill is not", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveLog label="Queries" entries={make(2)} />);
    expect(rows().some((r) => r.hasAttribute("data-new"))).toBe(false);
    rerender(<LiveLog label="Queries" entries={make(3)} />);
    await advance(500);
    expect(rows().map((r) => r.hasAttribute("data-new"))).toEqual([true, false, false]);
  });

  test("empty, error with Retry, and loading states keep the frame", () => {
    const onRetry = () => {};
    const { rerender } = render(<LiveLog label="Queries" entries={[]} />);
    expect(screen.getByText("Waiting for the first query")).toBeDefined();
    rerender(<LiveLog label="Queries" entries={make(2)} status="error" onRetry={onRetry} />);
    expect(screen.getByText("The log stopped updating.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDefined();
    expect(screen.getByRole("log")).toBeDefined();
    rerender(<LiveLog label="Queries" entries={[]} status="loading" />);
    expect(document.querySelector(".rt-log__skeleton")?.getAttribute("aria-busy")).toBe("true");
  });

  test("a row's domain toggle expands it (the phone form)", () => {
    render(<LiveLog label="Queries" entries={make(1)} />);
    const toggle = rows()[0]!.querySelector("button")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(rows()[0]!.hasAttribute("data-open")).toBe(true);
  });

  test("axe clean and hydrates cleanly", async () => {
    const { container, unmount } = render(<LiveLog label="Queries" entries={make(4)} />);
    await expectNoA11yViolations(container);
    unmount();
    const ssr = await expectCleanHydration(<LiveLog label="Queries" entries={make(4)} />);
    ssr.unmount();
  });
});

describe("LiveLog for any log (#316)", () => {
  test("rows that still use domain are drawn, and say once in development what to change", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<LiveLog label="Queries" entries={make(2)} />);
    rerender(<LiveLog label="Queries" entries={make(3)} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toMatch(/LiveLog.*subject.*domain/);
    warn.mockClear();
    render(<LiveLog label="Deploys" entries={[{ id: "1", at: T0, source: "shop", subject: "Add gift cards", result: "allowed" }]} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  const RESULTS = { shipped: { label: "Shipped" }, queued: { label: "Queued", look: "dotted" }, failed: { label: "Failed", look: "failed" }, held: { label: "Held", look: "mark" } } as const;
  const at = (s: number) => T0 + s * 1000;
  const deploys: LogRow[] = (["held", "failed", "queued", "shipped"] as const).map((result, i) => ({ id: `r${i}`, at: at(4 - i), source: "web", subject: `Release ${4 - i}`, result }));

  test("rows take a neutral subject, and results the caller's words and looks", async () => {
    const { container } = render(<LiveLog label="Deploys" entries={deploys} results={RESULTS} />);
    expect(rows().map((r) => r.querySelector(".rt-log__domain")!.textContent)).toEqual(["Release 4", "Release 3", "Release 2", "Release 1"]);
    const results = rows().map((r) => r.querySelector(".rt-log__result")!);
    expect(results.map((r) => r.textContent)).toEqual(["Held", "Failed", "Queued", "Shipped"]);
    expect(results.map((r) => r.getAttribute("data-look"))).toEqual(["mark", "failed", "dotted", "solid"]);
    // A shape as well as the word: the failure and the mark draw one.
    expect(results.map((r) => r.children.length)).toEqual([1, 1, 0, 0]);
    await expectNoA11yViolations(container);
  });

  test("a result with no entry in results shows its own word", () => {
    render(<LiveLog label="Deploys" entries={[{ ...deploys[0]!, result: "Skipped" }]} results={RESULTS} />);
    expect(rows()[0]!.querySelector(".rt-log__result")!.textContent).toBe("Skipped");
  });

  test("the old field and words still work, unchanged", () => {
    render(<LiveLog label="Queries" entries={make(3)} />);
    expect(firstDomain()).toBe("d2.example.com");
    expect(rows().map((r) => r.querySelector(".rt-log__result")!.getAttribute("data-look"))).toEqual(["mark", "dotted", "solid"]);
    expect(rows().map((r) => r.querySelector(".rt-log__result")!.getAttribute("data-result"))).toEqual(["blocked", "cached", "allowed"]);
  });

  test("every fixed word has a prop", async () => {
    const { advance } = useFakeTimers();
    const words = {
      label: "Livraisons",
      results: RESULTS,
      pauseLabel: "Pause",
      resumeLabel: "Reprendre",
      catchUpLabel: "Rattraper",
      retryLabel: "Réessayer",
      loadingLabel: "Chargement",
      newLabel: (n: number) => `${n} nouvelles`,
      waitingLabel: (n: number, paused: boolean) => `${paused ? "En pause" : "Vous lisez"}: ${n}`,
      errorLabel: "Arrêté",
    };
    const { container, rerender } = render(<LiveLog {...words} entries={deploys} />);
    const more = [{ ...deploys[0]!, id: "r9", subject: "Release 5" }, ...deploys];
    rerender(<LiveLog {...words} entries={more} />);
    await advance(500);
    await advance(100); // the region is refilled 50ms after it is cleared
    expect(container.querySelector('[role="status"]')!.textContent).toBe("1 nouvelles");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Reprendre" })).toBeTruthy();
    rerender(<LiveLog {...words} entries={[{ ...deploys[0]!, id: "r10" }, ...more]} />);
    await advance(600);
    expect(container.querySelector(".rt-log__waiting")!.textContent).toBe("En pause: 1Rattraper");
    rerender(<LiveLog {...words} entries={more} status="loading" />);
    expect(screen.getByText("Chargement")).toBeTruthy();
    rerender(<LiveLog {...words} entries={more} status="error" onRetry={() => {}} />);
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeTruthy();
  });
});
