// DeltaBar (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { chartContract, expectMotion } from "../../../test/react/chart-contract";
import { DeltaBar } from "./delta-bar";

const A = { label: "Kites", slot: 1 } as const;
const B = { label: "Kite allies", slot: 1, screen: "hatch" } as const;
const C = { label: "Herons", slot: 2 } as const;

describe("DeltaBar", () => {
  chartContract((p) => <DeltaBar title="Change" unit="seats" rows={[{ ...A, value: 10 }, { ...C, value: -4 }]} {...p} />);

  test("DeltaBar: a side, a sign and a triangle for each change; none for no change", () => {
    const { container } = render(<DeltaBar title="Change" unit="seats" rows={[{ ...A, value: 10 }, { ...B, value: 0 }, { ...C, value: -4 }]} />);
    const items = [...container.querySelectorAll("li")];
    expect(items.map((li) => li.dataset.side)).toEqual(["up", "same", "down"]);
    expect(items.map((li) => li.querySelector(".rt-delta__value")!.textContent)).toEqual(["+10", "0", "−4"]);
    expect(items.map((li) => li.querySelectorAll("path").length)).toEqual([1, 0, 1]);
  });

  test("sorts by change, with a missing number last", () => {
    const { container } = render(<DeltaBar title="Change" unit="seats" rows={[{ ...A, value: null }, { ...B, value: -7 }, { ...C, value: 3 }]} />);
    expect([...container.querySelectorAll(".rt-delta__name")].map((x) => x.textContent)).toEqual(["Herons", "Kite allies", "Kites"]);
    expect(container.querySelector("li:last-child")).toHaveTextContent("No data");
    expectMotion(container, "grow-x", 2);
  });
});
