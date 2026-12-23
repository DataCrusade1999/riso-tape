// TimeSeries (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { chartContract, expectMotion } from "../../../test/react/chart-contract";
import { TimeSeries } from "./time-series";

const A = { label: "Kites", slot: 1 } as const;
const C = { label: "Herons", slot: 2 } as const;
const SERIES = [A, C];
const YEARS = [
  { label: "2001", values: [10, 30] },
  { label: "2006", values: [null, 20] },
  { label: "2011", values: [40, 25] },
];

describe("TimeSeries", () => {
  chartContract((p) => <TimeSeries title="Seats since 2001" unit="seats" series={SERIES} points={YEARS} {...p} />);

  test("a missing value breaks the line and is said, never drawn at zero", () => {
    const { container } = render(<TimeSeries title="Seats" unit="seats" series={SERIES} points={YEARS} />);
    expect(container.querySelector(".rt-time__line")!.getAttribute("d")!.match(/M/g)).toHaveLength(2);
    expect(container.querySelectorAll(".rt-time__dot")).toHaveLength(5);
    fireEvent.click(screen.getByText("Show as table"));
    expect(screen.getByRole("table")).toHaveTextContent("No data");
  });

  test("the keyboard reaches every point, and the tooltip names every line", () => {
    const { container } = render(<TimeSeries title="Seats" unit="seats" series={SERIES} points={YEARS} />);
    const plot = screen.getByRole("group", { name: /^Seats/ });
    const said = () => container.querySelector('[aria-live="polite"]')!.textContent;
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(said()).toBe("2001: Kites 10 seats, Herons 30 seats");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(said()).toBe("2006: Kites no data, Herons 20 seats");
    expect(container.querySelector(".rt-data__tip")).toHaveTextContent("2006");
    fireEvent.keyDown(plot, { key: "End" });
    expect(said()).toMatch(/^2011/);
  });

  test("a dashed line marks a value in words, and lines are labelled at their end", () => {
    const { container } = render(<TimeSeries title="Seats" unit="seats" series={SERIES} points={YEARS} marker={{ value: 30, label: "Majority" }} />);
    expect(container.querySelector<HTMLElement>(".rt-time__marker")!.style.insetBlockEnd).toBe("75%");
    expect(screen.getByText("Majority, 30")).toBeInTheDocument();
    expect([...container.querySelectorAll(".rt-time__end")].map((x) => x.textContent)).toEqual(["Kites 40", "Herons 25"]);
    expectMotion(container, "draw", 1);
  });

  test("points sit at their place in time when they have one", () => {
    const { container } = render(<TimeSeries title="Seats" unit="seats" series={[A]} points={[{ label: "1", at: 1, values: [1] }, { label: "2", at: 2, values: [1] }, { label: "5", at: 5, values: [1] }]} />);
    expect([...container.querySelectorAll<HTMLElement>(".rt-time__dot")].map((x) => x.style.insetInlineStart)).toEqual(["0%", "25%", "100%"]);
  });
});
