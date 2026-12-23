// RampKey (DESIGN.md 14.8, boards G6 and G8). Every name here is made up.
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { RampKey } from "./ramp-key";

const MARGIN = ["Under 1%", "1 to 5%", "5 to 10%", "10 to 20%", "Over 20%"] as const;

describe("RampKey", () => {
  test("RampKey: five steps in words, triangles on the sides of a swing, and no data on its own", async () => {
    const { container, rerender } = render(<RampKey title="Winning margin" ramp="margin" steps={MARGIN} noDataLabel="Not counted" />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([...MARGIN]);
    expect(container.querySelectorAll("path")).toHaveLength(0);
    expect(screen.getByText("Not counted")).toHaveClass("rt-no-data");
    rerender(<RampKey title="Swing" ramp="swing" steps={["Far down", "Down", "Same", "Up", "Far up"]} />);
    expect(container.querySelectorAll("path")).toHaveLength(4);
    await expectNoA11yViolations(container);
  });
});
