// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OverprintPage from "../app/(overprint)/page";
import { expectNoA11yViolations } from "../test/axe";
import { ScreenCode } from "./screen-code";

describe("ScreenCode", () => {
  it("is closed at first, and opens and closes with the button", () => {
    render(<ScreenCode name="screen.tsx" source="const a = 1;" />);
    const toggle = screen.getByRole("button", { name: "See the code" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("const a = 1;")).not.toBeVisible();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("const a = 1;")).toBeVisible();
    expect(screen.getByRole("region", { name: "screen.tsx" })).toBeVisible();
    fireEvent.click(toggle);
    expect(screen.getByText("const a = 1;")).not.toBeVisible();
  });

  it("has no axe violations when open", async () => {
    const { container } = render(<ScreenCode name="screen.tsx" source="const a = 1;" />);
    fireEvent.click(screen.getByRole("button", { name: "See the code" }));
    await expectNoA11yViolations(container);
  });
});

describe("the Overprint page", () => {
  it("shows its own screen's source", () => {
    render(<OverprintPage />);
    fireEvent.click(screen.getByRole("button", { name: "See the code" }));
    const code = screen.getByRole("region", { name: "overprint-dashboard.tsx" });
    expect(code).toHaveTextContent('from "@datacrusade1999/riso-tape/react"');
    expect(code).toHaveTextContent("export function OverprintDashboard");
  });

  it("puts the screen between the hero and the getting started steps", () => {
    render(<OverprintPage />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "A service dashboard, in Overprint",
      "Get started",
    ]);
  });
});
