// CompareBar (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { render, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { chartContract, expectMotion } from "../../../test/react/chart-contract";
import { CompareBar } from "./compare-bar";

const A = { label: "Kites", slot: 1 } as const;
const C = { label: "Herons", slot: 2 } as const;

describe("CompareBar", () => {
  chartContract((p) => <CompareBar title="Seats" unit="seats" beforeLabel="2006" afterLabel="2011" rows={[{ ...A, before: 30, after: 40 }]} {...p} />);

  test("CompareBar shares one scale and says when a number is missing", () => {
    const { container } = render(<CompareBar title="Seats" unit="seats" beforeLabel="2006" afterLabel="2011" rows={[{ ...A, before: 80, after: 40 }, { ...C, before: null, after: 20 }]} noDataLabel="Did not stand" />);
    const widths = [...container.querySelectorAll<HTMLElement>(".rt-compare__bar")].map((b) => b.style.getPropertyValue("--_r"));
    expect(widths).toEqual(["1", "0.5", "0.25"]);
    expect(within(container.querySelector("ul")!).getByText("Did not stand")).toBeInTheDocument();
  });

  test("each number says which set it is from", () => {
    const { container } = render(<CompareBar title="Seats" unit="seats" beforeLabel="2006" afterLabel="2011" rows={[{ ...C, before: 80, after: 40 }]} />);
    expect(container.querySelector("li")).toHaveTextContent("Herons2006: 802011: 40");
    expectMotion(container, "grow-x", 2);
  });
});
