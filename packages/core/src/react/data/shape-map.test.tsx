// ShapeMap (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { chartContract } from "../../../test/react/chart-contract";
import { ShapeMap } from "./shape-map";

const A = { label: "Kites", slot: 1 } as const;
const C = { label: "Herons", slot: 2 } as const;
const MARGIN = ["Under 1%", "1 to 5%", "5 to 10%", "10 to 20%", "Over 20%"] as const;
const SHAPES = [
  { id: "n", label: "North", path: "M0 0h50v50h-50z", group: "Kites", detail: "Kites 6, Herons 2" },
  { id: "s", label: "South", path: "M0 50h50v50h-50z", group: "Herons" },
  { id: "e", label: "East", path: "M50 0h50v100h-50z" },
];

describe("ShapeMap", () => {
  chartContract((p) => <ShapeMap title="By region" viewBox="0 0 100 100" shapes={SHAPES} groups={[A, C]} {...p} />);

  test("arrows walk the shapes; one with no data says so", () => {
    const { container } = render(<ShapeMap title="By region" viewBox="0 0 100 100" shapes={SHAPES} groups={[A, C]} />);
    const map = screen.getByRole("group", { name: /^By region/ });
    const said = () => container.querySelector('[aria-live="polite"]')!.textContent;
    fireEvent.keyDown(map, { key: "ArrowRight" });
    expect(said()).toBe("North: Kites. Kites 6, Herons 2");
    fireEvent.keyDown(map, { key: "End" });
    expect(said()).toBe("East: No data");
    expect(container.querySelector('.rt-map__shape[data-empty=""]')).toBeInTheDocument();
  });

  test("selecting works from the map and from the table", () => {
    const onSelect = vi.fn();
    const { container } = render(<ShapeMap title="By region" viewBox="0 0 100 100" shapes={SHAPES} groups={[A, C]} selectedId="s" onSelect={onSelect} />);
    expect(container.querySelector(".rt-map__selected")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("group", { name: /^By region/ }), { key: "ArrowRight" });
    fireEvent.keyDown(screen.getByRole("group", { name: /^By region/ }), { key: "Enter" });
    expect(onSelect).toHaveBeenLastCalledWith("n");
    fireEvent.click(container.querySelectorAll(".rt-map__shape")[2]!);
    expect(onSelect).toHaveBeenLastCalledWith("e");
    fireEvent.click(screen.getByText("Show as table"));
    fireEvent.click(screen.getByRole("button", { name: "South" }));
    expect(onSelect).toHaveBeenLastCalledWith("s");
  });

  test("a ramp fills by step, with the ramp's key", () => {
    const { container } = render(<ShapeMap title="Margins" viewBox="0 0 100 100" shapes={[{ ...SHAPES[0]!, group: undefined, step: 5 }]} ramp="margin" steps={MARGIN} />);
    expect(container.querySelector<SVGElement>(".rt-map__shape")!.style.fill).toBe("var(--rt-color-data-margin-5)");
    expect(within(container.querySelector<HTMLElement>(".rt-ramp")!).getByText("Over 20%")).toBeInTheDocument();
  });

  test("the phone's list ranks the shapes by value, first ones only", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, label: `Place ${i}`, path: "M0 0h1v1z", group: "Kites", value: i }));
    const { container } = render(<ShapeMap title="By region" viewBox="0 0 100 100" shapes={many} groups={[A]} />);
    expect([...container.querySelectorAll(".rt-map__ranked li")].map((x) => x.textContent)).toEqual(["Place 88", "Place 77", "Place 66", "Place 55", "Place 44", "Place 33"]);
  });
});
