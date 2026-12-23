// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OverprintPage from "../app/(overprint)/page";
import { expectNoA11yViolations } from "../test/axe";
import { ScreenCode } from "./screen-code";

describe("ScreenCode", () => {
  it("is closed at first, and opens and closes with its summary", () => {
    render(<ScreenCode theme="overprint" name="screen.tsx" source="const a = 1;" />);
    const toggle = screen.getByText("See the code");
    expect(screen.getByText("const a = 1;")).not.toBeVisible();
    fireEvent.click(toggle);
    expect(screen.getByText("const a = 1;")).toBeVisible();
    expect(screen.getByRole("region", { name: "screen.tsx" })).toBeVisible();
    fireEvent.click(toggle);
    expect(screen.getByText("const a = 1;")).not.toBeVisible();
  });

  it.each([
    ["overprint", '<html lang="en">', '<html lang="en" data-theme="dark">'],
    ["bands", '<html lang="en" data-theme="bands">', '<html lang="en" data-theme="bands" data-scheme="dark">'],
    ["gazette", '<html lang="en" data-theme="gazette">', '<html lang="en" data-theme="gazette" data-scheme="dark">'],
  ] as const)("shows what light and dark need in %s", (theme, light, dark) => {
    render(<ScreenCode theme={theme} name="screen.tsx" source="const a = 1;" />);
    fireEvent.click(screen.getByText("See the code"));
    expect(screen.getByRole("region", { name: "index.html, light" })).toHaveTextContent(light);
    expect(screen.getByRole("region", { name: "index.html, dark" })).toHaveTextContent(dark);
  });

  it("has no axe violations when open", async () => {
    const { container } = render(<ScreenCode theme="overprint" name="screen.tsx" source="const a = 1;" />);
    fireEvent.click(screen.getByText("See the code"));
    await expectNoA11yViolations(container);
  });
});

describe("the Overprint page", () => {
  it("shows its own screen's source", () => {
    render(<OverprintPage />);
    fireEvent.click(screen.getByText("See the code"));
    const code = screen.getByRole("region", { name: "overprint-dashboard.tsx" });
    expect(code).toHaveTextContent('from "@datacrusade1999/riso-tape/react"');
    expect(code).toHaveTextContent("export function OverprintDashboard");
  });

  it("puts the screen between the other looks and the getting started steps", () => {
    render(<OverprintPage />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "The same components, in the other two looks",
      "A service dashboard, in Overprint",
      "Get started",
    ]);
  });
});
