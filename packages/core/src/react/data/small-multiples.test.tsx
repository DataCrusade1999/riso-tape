// SmallMultiples (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { render, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { chartContract } from "../../../test/react/chart-contract";
import { SmallMultiples } from "./small-multiples";

const A = { label: "Kites", slot: 1 } as const;
const B = { label: "Kite allies", slot: 1, screen: "hatch" } as const;
const C = { label: "Herons", slot: 2 } as const;
const SEGMENTS = [{ ...A, value: 40, side: "Left" }, { ...B, value: 15, side: "Left" }, { ...C, value: 35, side: "Right" }];

describe("SmallMultiples", () => {
  chartContract((p) => <SmallMultiples title="By region" unit="seats" rows={[{ label: "North", segments: SEGMENTS }]} {...p} />);

  test("SmallMultiples: one scale for every row, and each group once in the legend", () => {
    const { container } = render(<SmallMultiples title="By region" unit="seats" rows={[{ label: "North", detail: "90 seats", segments: SEGMENTS }, { label: "South", segments: [{ ...C, value: 45 }] }]} />);
    expect([...container.querySelectorAll<HTMLElement>(".rt-multiples__bar")].map((b) => b.style.inlineSize)).toEqual(["100%", "50%"]);
    expect(within(container.querySelector<HTMLElement>(".rt-legend")!).getAllByRole("listitem")).toHaveLength(3);
  });

  test("shares under 1 still fill their row's bar", () => {
    const { container } = render(<SmallMultiples title="By region" unit="share" rows={[{ label: "North", segments: [{ ...A, value: 0.3 }, { ...C, value: 0.2 }] }, { label: "South", segments: [{ ...C, value: 1 }] }, { label: "East", segments: [{ ...C, value: 0 }] }]} />);
    const grow = [...container.querySelectorAll(".rt-multiples__bar")].map((b) => [...b.querySelectorAll<HTMLElement>(".rt-ink")].map((x) => Number(x.style.flexGrow)));
    expect(grow).toEqual([[0.6, 0.4], [1], [0]]);
  });

  test("each row reads as a sentence", () => {
    const { container } = render(<SmallMultiples title="By region" unit="seats" rows={[{ label: "North", detail: "90 seats", segments: SEGMENTS }]} />);
    expect(container.querySelector(".rt-multiples__row")).toHaveTextContent("North90 seatsKites 40, Kite allies 15, Herons 35");
  });
});
