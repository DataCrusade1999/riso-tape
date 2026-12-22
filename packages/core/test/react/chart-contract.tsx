// What every data chart promises (DESIGN.md 14.8): a named figure, its numbers in a table, the
// four states, one build, and server HTML that hydrates cleanly. Each chart's test calls it once.
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { JSX } from "react";
import { expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "./axe";
import { expectCleanHydration } from "./ssr";

export interface ContractProps {
  status?: "loading" | "empty" | "error";
  onRetry?: () => void;
}

export function chartContract(chart: (p?: ContractProps) => JSX.Element): void {
  test("is a named figure with its numbers in a table, and passes axe with the table open", async () => {
    const { container } = render(chart());
    expect(screen.getByRole("figure")).toHaveAccessibleName();
    fireEvent.click(screen.getByText("Show as table"));
    expect(within(screen.getByRole("table")).getAllByRole("row").length).toBeGreaterThan(1);
    await expectNoA11yViolations(container);
  });

  test("loading is busy, empty says so, and an error offers another try", async () => {
    const { container, rerender } = render(chart({ status: "loading" }));
    expect(container.querySelector("figure")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Show as table")).toBeNull();
    rerender(chart({ status: "empty" }));
    expect(screen.getByText("No data yet")).toHaveClass("rt-no-data");
    expect(screen.queryByText("Show as table")).toBeNull();
    const onRetry = vi.fn();
    rerender(chart({ status: "error", onRetry }));
    expect(screen.getByRole("alert")).toHaveTextContent("The data didn't load.");
    // The last good chart stays under the error.
    expect(screen.getByText("Show as table")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    await expectNoA11yViolations(container);
  });

  test("server HTML is the final chart, and hydrates cleanly", async () => {
    const { container, html, unmount } = await expectCleanHydration(chart());
    expect(html).not.toContain("data-rt-build");
    expect(container.querySelector("figure")).toHaveAttribute("data-rt-build");
    unmount();
  });
}

/** Marks that build carry their motion's name and place (DESIGN.md 14.6). */
export function expectMotion(container: Element, motion: string, count: number): void {
  expect(container.querySelectorAll(`[data-rt-motion="${motion}"]`)).toHaveLength(count);
}
