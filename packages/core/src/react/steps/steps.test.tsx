// Steps (board B27): a numbered list whose numbers are read once.
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Steps } from "./steps";

const items = [
  { title: "Install it", body: "One package.", content: <code>npm install</code> },
  { title: "Pick a theme", body: "On the page or a section." },
];

describe("Steps", () => {
  test("is an ordered list; each heading carries its number once, hidden, and the drawn one is silent", async () => {
    const { container } = render(<Steps items={items} aria-label="Get started" />);
    const list = screen.getByRole("list", { name: "Get started" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Step 1: Install it", "Step 2: Pick a theme"]);
    expect([...container.querySelectorAll(".rt-steps__number")].map((n) => [n.textContent, n.getAttribute("aria-hidden")])).toEqual([["1", "true"], ["2", "true"]]);
    expect(screen.getByText("npm install")).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  test("takes another heading level, word, first number and look", () => {
    const { container } = render(<Steps items={items} headingAs="h2" stepLabel="Schritt" start={3} look="track" className="mine" />);
    expect(screen.getByRole("heading", { level: 2, name: "Schritt 3: Install it" })).toBeInTheDocument();
    const list = container.querySelector("ol.rt-steps.mine")!;
    expect(list).toHaveAttribute("data-look", "track");
    expect(list).toHaveAttribute("start", "3");
  });

  test("hydrates cleanly", async () => {
    await expectCleanHydration(<Steps items={items} />);
  });

  test("does not take `reversed`: steps are done in order, and the drawn numbers would disagree with the list", () => {
    // @ts-expect-error -- typecheck fails here if the prop comes back
    render(<Steps items={items} reversed />);
  });
});
