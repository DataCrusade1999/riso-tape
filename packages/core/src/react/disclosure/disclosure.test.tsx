// Disclosure (board B27): a native details element, so it works with no JavaScript.
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Disclosure } from "./disclosure";

describe("Disclosure", () => {
  test("is closed at first, and its summary opens and closes the block", async () => {
    const onToggle = vi.fn();
    const { container } = render(<Disclosure summary="See the code" onToggle={onToggle} className="mine">const a = 1;</Disclosure>);
    const details = container.querySelector("details.rt-disclosure.mine")!;
    expect(details).not.toHaveAttribute("open");
    expect(screen.getByText("const a = 1;")).not.toBeVisible();
    fireEvent.click(screen.getByText("See the code"));
    expect(details).toHaveAttribute("open");
    expect(screen.getByText("const a = 1;")).toBeVisible();
    await expectNoA11yViolations(container);
    fireEvent.click(screen.getByText("See the code"));
    expect(details).not.toHaveAttribute("open");
  });

  test("can start open, take a look, and share a name so that one stays open at a time", () => {
    const { container } = render(<Disclosure summary="One" open look="link" name="questions">Answer</Disclosure>);
    const details = container.querySelector("details")!;
    expect(details).toHaveAttribute("open");
    expect(details).toHaveAttribute("data-look", "link");
    expect(details).toHaveAttribute("name", "questions");
  });

  test("the button look is the secondary button", () => {
    const { container } = render(<Disclosure summary="See the code" look="button">x</Disclosure>);
    expect(container.querySelector("summary")).toHaveClass("rt-button");
    expect(container.querySelector("summary")).toHaveAttribute("data-variant", "secondary");
  });

  test("its marks are hidden from assistive technology, and it hydrates cleanly", async () => {
    const { container } = await expectCleanHydration(<Disclosure summary="See the code">x</Disclosure>);
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});
