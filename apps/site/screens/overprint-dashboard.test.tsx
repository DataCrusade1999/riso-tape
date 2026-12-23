// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test/axe";
import { OverprintDashboard } from "./overprint-dashboard";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const queriesToday = () => screen.getByText("Queries today").parentElement!.querySelector("dd")!.textContent;

describe("OverprintDashboard", () => {
  it("gives every service a status with a word and a shape", () => {
    render(<OverprintDashboard />);
    const services = within(screen.getByRole("list", { name: "Services" })).getAllByRole("listitem");
    expect(services).toHaveLength(6);
    for (const service of services) {
      const badge = service.querySelector("[data-status]")!;
      expect(badge.textContent).toMatch(/^(Live|Down|Paused|Stale|Cached)/);
      expect(badge.querySelector("svg")).not.toBeNull();
    }
  });

  it("shows one failure, so it stands out", () => {
    const { container } = render(<OverprintDashboard />);
    expect(container.querySelectorAll('[data-status="down"]')).toHaveLength(1);
  });

  it("updates the counters as reports arrive", () => {
    render(<OverprintDashboard />);
    const before = queriesToday();
    act(() => void vi.advanceTimersByTime(10_000));
    expect(queriesToday()).not.toBe(before);
  });

  it("stops everything while paused, and says so on the badge and the chart", () => {
    render(<OverprintDashboard />);
    const panel = screen.getByRole("region", { name: "Home resolver" });
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    const before = queriesToday();
    act(() => void vi.advanceTimersByTime(30_000));
    expect(queriesToday()).toBe(before);
    expect(within(panel).getByRole("heading", { name: "Home resolver" }).parentElement).toHaveTextContent("Paused");
    expect(screen.getByText(/^Paused since/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    act(() => void vi.advanceTimersByTime(10_000));
    expect(queriesToday()).not.toBe(before);
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    const { container } = render(<OverprintDashboard />);
    await expectNoA11yViolations(container, { "heading-order": { enabled: false } });
  });
});
