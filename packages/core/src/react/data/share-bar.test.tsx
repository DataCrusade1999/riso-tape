// ShareBar (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { chartContract, expectMotion } from "../../../test/react/chart-contract";
import { ShareBar } from "./share-bar";

const A = { label: "Kites", slot: 1 } as const;
const B = { label: "Kite allies", slot: 1, screen: "hatch" } as const;
const C = { label: "Herons", slot: 2 } as const;
const SEGMENTS = [{ ...A, value: 40, side: "Left" }, { ...B, value: 15, side: "Left" }, { ...C, value: 35, side: "Right" }];

describe("ShareBar", () => {
  chartContract((p) => <ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} {...p} />);

  test("the table is a link by default, a button if asked, and a switch puts it in the chart's place (#390)", () => {
    const { container, rerender } = render(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} />);
    const look = () => container.querySelector(".rt-disclosure")?.getAttribute("data-look");
    expect(look()).toBe("link");
    rerender(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} tableControl="button" />);
    expect(look()).toBe("button");
    rerender(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} tableControl="switch" chartLabel="Bar" tableLabel="Numbers" viewLabel="Show" />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("radiogroup", { name: "Show" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Numbers" }));
    expect(screen.getByRole("table", { name: "Seats" })).toBeInTheDocument();
    expect(container.querySelector(".rt-share")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Bar" }));
    expect(container.querySelector(".rt-share")).toBeInTheDocument();
    // It has built once, so it comes back whole.
    expect(container.querySelector(".rt-data")).toHaveAttribute("data-rt-build", "done");
  });

  test("arrows read each block, and Escape lets go", () => {
    render(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} />);
    const plot = screen.getByRole("group", { name: /^Seats/ });
    const said = () => document.querySelector('[aria-live="polite"]')!.textContent;
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(said()).toBe("Kites: 40 seats, 40%");
    fireEvent.keyDown(plot, { key: "End" });
    expect(said()).toBe("Not in yet: 10 seats, 10%");
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(said()).toBe("");
  });

  test("what is not in yet is a dotted block, never empty paper", () => {
    const { container, rerender } = render(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} />);
    expect(container.querySelector(".rt-share__rest")).toHaveTextContent("10");
    rerender(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} />);
    expect(container.querySelector(".rt-share__rest")).toBeNull();
  });

  test("the marker sits at its value and has a word", () => {
    const { container } = render(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} marker={{ value: 51, label: "Majority" }} />);
    expect(container.querySelector<HTMLElement>(".rt-share__marker")!.style.insetInlineStart).toBe("51%");
    expect(screen.getByText("Majority, 51")).toBeInTheDocument();
  });

  test("sides carry a bracket and their total, and the plot's name says them", () => {
    const { container } = render(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} total={100} />);
    const sides = [...container.querySelectorAll<HTMLElement>(".rt-share__side[data-named]")];
    expect(sides.map((x) => x.textContent)).toEqual(["Left 55", "Right 35"]);
    expect(sides.map((x) => x.style.flexGrow)).toEqual(["55", "35"]);
    expect(screen.getByRole("group", { name: "Seats: Left 55, Right 35, of 100 seats" })).toBeInTheDocument();
  });

  test("big blocks are labelled directly, small ones are in the key", () => {
    const { container } = render(<ShareBar title="Seats" unit="seats" segments={[{ ...A, value: 97 }, { ...C, value: 3 }]} />);
    expect([...container.querySelectorAll(".rt-share__label")].map((x) => x.textContent)).toEqual(["97Kites"]);
    expect([...container.querySelectorAll(".rt-key__item")].map((x) => x.textContent)).toEqual(["Kites97", "Herons3"]);
  });

  test("numbers are the server's until hydration, then the reader's; formatValue replaces both", () => {
    const { container } = render(<ShareBar title="Votes" unit="votes" segments={[{ ...A, value: 1234567 }]} formatValue={(n) => `${n / 1e6}m`} />);
    expect(container.querySelector(".rt-share__label")).toHaveTextContent("1.234567m");
  });

  test("blocks build in order", () => {
    const { container } = render(<ShareBar title="Seats" unit="seats" segments={SEGMENTS} />);
    expectMotion(container, "grow-x", 3);
    expect(container.querySelectorAll<HTMLElement>("[data-rt-motion]")[2]!.style.getPropertyValue("--_order")).toBe("2");
  });
});
