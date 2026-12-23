// UnitGrid (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { chartContract, expectMotion } from "../../../test/react/chart-contract";
import { UnitGrid } from "./unit-grid";

const A = { label: "Kites", slot: 1 } as const;
const B = { label: "Kite allies", slot: 1, screen: "hatch" } as const;
const C = { label: "Herons", slot: 2 } as const;
const SEGMENTS = [{ ...A, value: 40, side: "Left" }, { ...B, value: 15, side: "Left" }, { ...C, value: 35, side: "Right" }];

describe("UnitGrid", () => {
  chartContract((p) => <UnitGrid title="The house" unit="seats" groups={SEGMENTS} {...p} />);

  test("UnitGrid draws one mark for each unit; a sub-group is a ring in the hemicycle", () => {
    const { container, rerender } = render(<UnitGrid title="The house" unit="seats" groups={SEGMENTS} marker={{ value: 46, label: "Majority" }} />);
    expect(container.querySelectorAll("circle.rt-units__mark")).toHaveLength(90);
    expect(container.querySelectorAll('circle.rt-units__mark[data-ring=""]')).toHaveLength(15);
    expect(screen.getByText("90")).toBeInTheDocument();
    expect(screen.getByText("Majority, 46")).toBeInTheDocument();
    expect(container.querySelector(".rt-units__marker")).toBeInTheDocument();
    rerender(<UnitGrid title="Votes" unit="percent" shape="waffle" groups={SEGMENTS} />);
    expect(container.querySelectorAll("rect.rt-units__mark")).toHaveLength(90);
  });

  test("units not in yet are dotted, and the marks fill left to right", () => {
    const { container } = render(<UnitGrid title="The house" unit="seats" groups={SEGMENTS} total={100} />);
    expect(container.querySelectorAll('.rt-units__mark[data-rest=""]')).toHaveLength(10);
    expectMotion(container, "fill", 100);
    expect(container.querySelector<SVGElement>("[data-rt-motion]")!.style.getPropertyValue("--_at")).toBe("0");
    expect(container.querySelector(".rt-units__total")).toHaveTextContent("100");
  });
});
