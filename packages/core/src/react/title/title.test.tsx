// Title (board B26, DESIGN.md 2.5 and 2.6): a heading printed out of register.
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Title } from "./title";

describe("Title", () => {
  test("is an h1 that is read once, whatever is printed behind it", async () => {
    const { container, rerender } = render(<Title id="t" className="mine">Print it loud</Title>);
    const h1 = screen.getByRole("heading", { level: 1, name: "Print it loud" });
    expect(h1).toHaveClass("rt-title", "mine");
    expect(h1).toHaveAttribute("id", "t");
    expect(container.querySelectorAll('.rt-title__ghost[aria-hidden="true"]')).toHaveLength(1);
    rerender(<Title look="layered">Print it loud</Title>);
    expect(container.querySelectorAll('.rt-title__ghost[aria-hidden="true"]')).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Print it loud" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  test("takes another heading level, size and look", () => {
    render(<Title as="h2" size="heading" look="bright">Loops</Title>);
    const h2 = screen.getByRole("heading", { level: 2 });
    expect(h2).toHaveAttribute("data-size", "heading");
    expect(h2).toHaveAttribute("data-look", "bright");
  });

  test("plain drops the second ink, for a face with its own shadow", () => {
    const { container } = render(<Title plain face="display">Loops</Title>);
    expect(container.querySelector(".rt-title__ghost")).toBeNull();
    expect(container.querySelector(".rt-title")).toHaveAttribute("data-face", "display");
  });

  test("hydrates cleanly", async () => {
    await expectCleanHydration(<Title look="layered">Loops</Title>);
  });
});
