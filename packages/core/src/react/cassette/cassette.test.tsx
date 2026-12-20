// The 2D cassette (plan 3.22, batch 11).
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Cassette } from "./cassette";

describe("Cassette", () => {
  test("decorative by default: hidden, not focusable, on the 520 by 330 viewBox", async () => {
    const { container } = render(<Cassette name="Mixtape" />);
    const svg = container.querySelector("svg") as SVGSVGElement;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
    expect(svg.getAttribute("viewBox")).toBe("0 0 520 330");
    expect(svg.querySelectorAll(".rt-cassette__reel")).toHaveLength(2);
    expect(svg.querySelectorAll(".rt-cassette__name")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  test("not decorative: an image named by its title", async () => {
    const { container } = render(<Cassette name="Mixtape" decorative={false} reels="live" />);
    expect(screen.getByRole("img", { name: "Mixtape" })).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("data-reels")).toBe("live");
    await expectNoA11yViolations(container);
  });

  test("empty: No tape, no reels, reels off", () => {
    const { container } = render(<Cassette name="Mixtape" state="empty" />);
    const svg = container.querySelector("svg") as SVGSVGElement;
    expect(svg.querySelectorAll(".rt-cassette__reel")).toHaveLength(0);
    expect(svg.textContent).toContain("No tape");
    expect(svg.getAttribute("data-reels")).toBe("off");
  });

  test("variant: default sets no attribute, alt sets data-variant", () => {
    const { container, rerender } = render(<Cassette name="Mixtape" />);
    const svg = () => container.querySelector("svg") as SVGSVGElement;
    expect(svg().hasAttribute("data-variant")).toBe(false);
    rerender(<Cassette name="Mixtape" variant="default" />);
    expect(svg().hasAttribute("data-variant")).toBe(false);
    rerender(<Cassette name="Mixtape" variant="alt" />);
    expect(svg().getAttribute("data-variant")).toBe("alt");
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<Cassette name="Mixtape" decorative={false} />);
    unmount();
  });
});
