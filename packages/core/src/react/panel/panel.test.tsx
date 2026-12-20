// Panel (board B21, DESIGN.md 13.4): a framed block whose shadow follows the theme.
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Panel } from "./panel";

describe("Panel", () => {
  test("renders a div with its content and passes props through", async () => {
    const { container } = render(
      <Panel aria-labelledby="h" id="p" className="mine">
        <h2 id="h">Queries today</h2>
      </Panel>,
    );
    const panel = container.querySelector(".rt-panel")!;
    expect(panel.tagName).toBe("DIV");
    expect(panel.className).toBe("rt-panel mine");
    expect(panel.id).toBe("p");
    expect(screen.getByText("Queries today")).toBeTruthy();
    expect(panel.hasAttribute("data-shadow")).toBe(false);
    expect(screen.getByRole("region", { name: "Queries today" })).toBe(panel);
    await expectNoA11yViolations(container);
  });

  test("an unnamed panel stays a plain div; an explicit role wins", () => {
    const { container, rerender } = render(<Panel>Body</Panel>);
    expect(container.firstElementChild!.hasAttribute("role")).toBe(false);
    rerender(<Panel aria-label="Summary" role="group">Body</Panel>);
    expect(container.firstElementChild!.getAttribute("role")).toBe("group");
  });

  test("shadow single and nested set data-shadow", () => {
    const { container, rerender } = render(<Panel shadow="single" />);
    expect(container.firstElementChild!.getAttribute("data-shadow")).toBe("single");
    rerender(<Panel shadow="nested" />);
    expect(container.firstElementChild!.getAttribute("data-shadow")).toBe("nested");
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<Panel shadow="nested">Body</Panel>);
    unmount();
  });
});
