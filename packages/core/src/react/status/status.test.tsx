// StatusBadge, LiveStatusBadge, deriveStatus, Chip, FilterChip and Heartbeat (plan 3.7, 3.8,
// 3.17; batch 4).
import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useFakeTimers } from "../../../test/react/timers";
import { Chip } from "../chip/chip";
import { FilterChip, FilterChipGroup, FilterChipGroupItem } from "../chip/filter-chip";
import { Heartbeat } from "../heartbeat/heartbeat";
import { relativeTime } from "../heartbeat/relative-time";
import { deriveStatus } from "./derive-status";
import { LiveStatusBadge } from "./live-status-badge";
import { type Status, StatusBadge } from "./status-badge";

const STATUSES: [Status, string][] = [
  ["live", "Live"],
  ["paused", "Paused"],
  ["down", "Down"],
  ["stale", "Stale"],
  ["cached", "Cached"],
];

afterEach(() => {
  vi.useRealTimers();
});

describe("StatusBadge", () => {
  test.each(STATUSES)("%s has its word and its own glyph, and no role", (status, word) => {
    const { container } = render(<StatusBadge status={status} />);
    const badge = container.querySelector(".rt-status")!;
    expect(badge.textContent).toBe(word);
    expect(badge.getAttribute("data-status")).toBe(status);
    expect(badge.hasAttribute("role")).toBe(false);
    const glyph = badge.querySelector("svg.rt-status__glyph")!;
    expect(glyph.getAttribute("data-glyph")).toBe(status);
    expect(glyph.getAttribute("aria-hidden")).toBe("true");
  });

  test("every glyph is drawn differently", () => {
    const shapes = STATUSES.map(([s]) => {
      const { container, unmount } = render(<StatusBadge status={s} />);
      const html = container.querySelector("svg")!.innerHTML;
      unmount();
      return html;
    });
    expect(new Set(shapes).size).toBe(STATUSES.length);
  });

  test("Live carries both the dot and the Bands tick, the CSS shows one per theme", () => {
    const { container } = render(<StatusBadge status="live" />);
    expect(container.querySelector(".rt-glyph-dot")).not.toBeNull();
    expect(container.querySelector(".rt-glyph-tick")).not.toBeNull();
  });

  test("sticker sets data-sticker, off by default", async () => {
    const { container, rerender } = render(<StatusBadge status="down" />);
    expect(container.querySelector(".rt-status")!.hasAttribute("data-sticker")).toBe(false);
    rerender(<StatusBadge status="down" sticker />);
    expect(container.querySelector(".rt-status")!.hasAttribute("data-sticker")).toBe(true);
    await expectNoA11yViolations(container);
  });

  test("label replaces the word (Stale with its age); size chip", () => {
    const { container } = render(<StatusBadge status="stale" label="Stale, 3 min" size="chip" />);
    const badge = container.querySelector(".rt-status")!;
    expect(badge.textContent).toBe("Stale, 3 min");
    expect(badge.getAttribute("data-size")).toBe("chip");
  });
});

describe("deriveStatus", () => {
  const now = 1_000_000;
  test("live within two intervals, stale after, stale with no report", () => {
    expect(deriveStatus({ lastReportAt: now - 1999, intervalMs: 1000, now })).toBe("live");
    expect(deriveStatus({ lastReportAt: now - 2000, intervalMs: 1000, now })).toBe("live");
    expect(deriveStatus({ lastReportAt: now - 2001, intervalMs: 1000, now })).toBe("stale");
    expect(deriveStatus({ lastReportAt: new Date(now - 5000), intervalMs: 1000, now, staleAfter: 6 })).toBe("live");
    expect(deriveStatus({ lastReportAt: null, intervalMs: 1000, now })).toBe("stale");
  });
  test("down beats paused beats cached beats the clock", () => {
    expect(deriveStatus({ lastReportAt: null, intervalMs: 1000, now, down: true, paused: true, cached: true })).toBe("down");
    expect(deriveStatus({ lastReportAt: null, intervalMs: 1000, now, paused: true, cached: true })).toBe("paused");
    expect(deriveStatus({ lastReportAt: null, intervalMs: 1000, now, cached: true })).toBe("cached");
  });
});

describe("LiveStatusBadge", () => {
  test("announce: nothing on mount, then the newest word at most once per interval", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveStatusBadge status="live" announce announceEveryMs={10_000} />);
    const region = screen.getByRole("status");
    expect(region.textContent).toBe("");
    rerender(<LiveStatusBadge status="stale" announce announceEveryMs={10_000} />);
    await advance(0);
    expect(region.textContent).toBe("Stale");
    rerender(<LiveStatusBadge status="down" announce announceEveryMs={10_000} />);
    await advance(1000);
    rerender(<LiveStatusBadge status="live" announce announceEveryMs={10_000} />);
    await advance(1000);
    expect(region.textContent).toBe("Stale");
    await advance(8000);
    expect(region.textContent).toBe("Live");
  });

  test("announce: changing announceEveryMs while a word waits still speaks it", async () => {
    const { advance } = useFakeTimers();
    const { rerender } = render(<LiveStatusBadge status="live" announce announceEveryMs={10_000} />);
    const region = screen.getByRole("status");
    rerender(<LiveStatusBadge status="stale" announce announceEveryMs={10_000} />);
    await advance(0);
    rerender(<LiveStatusBadge status="down" announce announceEveryMs={10_000} />);
    await advance(1000);
    rerender(<LiveStatusBadge status="down" announce announceEveryMs={5000} />);
    await advance(4000);
    expect(region.textContent).toBe("Down");
  });

  test("announce stays silent on mount under StrictMode's replayed effects", async () => {
    const { advance } = useFakeTimers();
    render(
      <StrictMode>
        <LiveStatusBadge status="live" announce />
      </StrictMode>,
    );
    await advance(0);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  test("heartbeat stays still on mount under StrictMode", () => {
    const { container } = render(
      <StrictMode>
        <LiveStatusBadge status="live" heartbeat reportKey={1} />
      </StrictMode>,
    );
    expect(container.querySelector(".rt-beat-dot")?.hasAttribute("data-beat")).toBe(false);
  });

  test("without announce there is no live region", () => {
    render(<LiveStatusBadge status="live" />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  test("heartbeat: the Live dot alternates a and b per report, never faster than 500ms", async () => {
    const { advance } = useFakeTimers();
    const { container, rerender } = render(<LiveStatusBadge status="live" heartbeat reportKey={1} />);
    const dot = () => container.querySelector(".rt-beat-dot")!;
    expect(dot().hasAttribute("data-beat")).toBe(false);
    rerender(<LiveStatusBadge status="live" heartbeat reportKey={2} />);
    expect(dot().getAttribute("data-beat")).toBe("a");
    await advance(100);
    rerender(<LiveStatusBadge status="live" heartbeat reportKey={3} />);
    expect(dot().getAttribute("data-beat")).toBe("a");
    await advance(500);
    rerender(<LiveStatusBadge status="live" heartbeat reportKey={4} />);
    expect(dot().getAttribute("data-beat")).toBe("b");
  });

  test("heartbeat: the beat clears once its animation ends, so nothing can replay it", async () => {
    const { advance } = useFakeTimers();
    const { container, rerender } = render(<LiveStatusBadge status="live" heartbeat reportKey={1} />);
    const dot = () => container.querySelector(".rt-beat-dot")!;
    rerender(<LiveStatusBadge status="live" heartbeat reportKey={2} />);
    expect(dot().getAttribute("data-beat")).toBe("a");
    act(() => {
      dot().dispatchEvent(new Event("animationend"));
    });
    expect(dot().hasAttribute("data-beat")).toBe(false);
    await advance(600);
    rerender(<LiveStatusBadge status="live" heartbeat reportKey={3} />);
    expect(dot().getAttribute("data-beat")).toBe("a");
  });

  test("heartbeat applies to Live only", () => {
    const { container } = render(<LiveStatusBadge status="paused" heartbeat reportKey={1} />);
    expect(container.querySelector(".rt-beat-dot")).toBeNull();
    expect(container.querySelector('svg[data-glyph="paused"]')).not.toBeNull();
  });
});

describe("Chip", () => {
  test("tones; Down always has its square and the word; not focusable", () => {
    const { container } = render(
      <>
        <Chip>Public</Chip>
        <Chip tone="outline">Sign in</Chip>
        <Chip tone="down">Down</Chip>
      </>,
    );
    const chips = Array.from(container.querySelectorAll(".rt-chip"));
    expect(chips.map((c) => c.getAttribute("data-tone"))).toEqual(["public", "outline", "down"]);
    expect(chips[2]!.querySelector(".rt-chip__square")?.getAttribute("aria-hidden")).toBe("true");
    expect(chips[2]!.textContent).toBe("Down");
    for (const c of chips) expect(c.hasAttribute("tabindex")).toBe(false);
  });
});

describe("FilterChip", () => {
  test("a toggle button with aria-pressed", async () => {
    const user = userEvent.setup();
    render(<FilterChip>Blocked</FilterChip>);
    const chip = screen.getByRole("button", { name: "Blocked" });
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    await user.click(chip);
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(chip.getAttribute("data-state")).toBe("on");
  });

  test("asChild puts the check inside the child, before its label", () => {
    render(
      <FilterChip asChild>
        <button type="button" data-own="">
          Blocked
        </button>
      </FilterChip>,
    );
    const chip = screen.getByRole("button", { name: "Blocked" });
    expect(chip.hasAttribute("data-own")).toBe(true);
    expect(chip.querySelector("svg.rt-chip__check")).not.toBeNull();
  });

  test("a group is labelled and toggles several", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <FilterChipGroup type="multiple" aria-label="Result" onValueChange={onValueChange}>
        <FilterChipGroupItem value="allowed">Allowed</FilterChipGroupItem>
        <FilterChipGroupItem value="blocked">Blocked</FilterChipGroupItem>
      </FilterChipGroup>,
    );
    // Radix gives a multiple group role="toolbar" (arrow keys move between chips).
    expect(screen.getByRole("toolbar", { name: "Result" })).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Allowed" }));
    await user.click(screen.getByRole("button", { name: "Blocked" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["allowed", "blocked"]);
  });
});

describe("Heartbeat", () => {
  test("relativeTime: seconds, minutes under an hour, then the clock", () => {
    const at = new Date(2026, 11, 10, 14, 2).getTime();
    expect(relativeTime(at, at + 12_000)).toEqual({ short: "12s ago", long: "Last report 12s ago" });
    expect(relativeTime(at, at + 4 * 60_000 + 5000)).toEqual({ short: "4 min ago", long: "Last report 4 min ago" });
    expect(relativeTime(at, at + 2 * 3_600_000)).toEqual({ short: "14:02", long: "Last report at 14:02" });
  });

  test("the word, the time text updating each second, and a time element", async () => {
    const { advance } = useFakeTimers();
    const at = Date.now();
    const { container } = render(<Heartbeat status="live" lastReportAt={at} reportKey={1} />);
    expect(container.querySelector(".rt-heartbeat__word")?.textContent).toBe("Live");
    expect(container.querySelector(".rt-heartbeat__long")?.textContent).toBe("Last report 0s ago");
    await advance(12_000);
    expect(container.querySelector(".rt-heartbeat__long")?.textContent).toBe("Last report 12s ago");
    expect(container.querySelector(".rt-heartbeat__short")?.textContent).toBe("12s ago");
    expect(container.querySelector("time")?.getAttribute("datetime")).toBe(new Date(at).toISOString());
    expect(container.querySelector('[role="status"], [aria-live]')).toBeNull();
  });

  test("beats only while live, alternating names, rate limited", async () => {
    const { advance } = useFakeTimers();
    const { container, rerender } = render(<Heartbeat status="live" lastReportAt={Date.now()} reportKey={1} />);
    const dot = () => container.querySelector(".rt-heartbeat__dot")!;
    rerender(<Heartbeat status="live" lastReportAt={Date.now()} reportKey={2} />);
    expect(dot().getAttribute("data-beat")).toBe("a");
    await advance(200);
    rerender(<Heartbeat status="live" lastReportAt={Date.now()} reportKey={3} />);
    expect(dot().getAttribute("data-beat")).toBe("a");
    await advance(400);
    rerender(<Heartbeat status="live" lastReportAt={Date.now()} reportKey={4} />);
    expect(dot().getAttribute("data-beat")).toBe("b");
    rerender(<Heartbeat status="paused" lastReportAt={Date.now()} reportKey={4} />);
    expect(dot().hasAttribute("data-beat")).toBe(false);
    expect(dot().getAttribute("data-status")).toBe("paused");
    // Back to live with no new report: no replayed beat; the next report beats.
    rerender(<Heartbeat status="live" lastReportAt={Date.now()} reportKey={4} />);
    expect(dot().hasAttribute("data-beat")).toBe(false);
    await advance(600);
    rerender(<Heartbeat status="live" lastReportAt={Date.now()} reportKey={5} />);
    expect(dot().hasAttribute("data-beat")).toBe(true);
  });

  test("no report yet", () => {
    const { container } = render(<Heartbeat status="stale" lastReportAt={null} />);
    expect(container.querySelector(".rt-heartbeat__since")?.textContent).toBe("No reports yet");
  });
});

describe("accessibility", () => {
  test("axe clean", async () => {
    const { container } = render(
      <div>
        {STATUSES.map(([s]) => (
          <StatusBadge key={s} status={s} />
        ))}
        <LiveStatusBadge status="live" heartbeat announce />
        <Chip>Public</Chip>
        <Chip tone="outline">Sign in</Chip>
        <Chip tone="down">Down</Chip>
        <FilterChipGroup type="multiple" aria-label="Result">
          <FilterChipGroupItem value="a">Allowed</FilterChipGroupItem>
        </FilterChipGroup>
        <Heartbeat status="live" lastReportAt={Date.now()} />
      </div>,
    );
    await expectNoA11yViolations(container);
  });

  test("renders on the server and hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <div>
        <StatusBadge status="cached" />
        <LiveStatusBadge status="live" heartbeat announce reportKey={1} />
        <Chip tone="down">Down</Chip>
        <FilterChip>Blocked</FilterChip>
        <Heartbeat status="live" lastReportAt={1_700_000_000_000} reportKey={1} />
      </div>,
    );
    unmount();
  });
});
