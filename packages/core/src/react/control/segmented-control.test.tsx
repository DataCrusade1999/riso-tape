// SegmentedControl (#270, DESIGN.md 14.8): a radio group drawn as one row of segments.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { SegmentedControl } from "./segmented-control";

const OPTIONS = [{ value: "votes", label: "Votes" }, { value: "seats", label: "Seats" }, { value: "change", label: "Change", disabled: true }];

describe("SegmentedControl", () => {
  test("a named radio group; the chosen segment has a tick beside its word", async () => {
    const { container } = render(<SegmentedControl label="Show" options={OPTIONS} defaultValue="votes" />);
    expect(screen.getByRole("radiogroup", { name: "Show" })).toBeTruthy();
    const [votes, seats, change] = screen.getAllByRole("radio");
    expect(votes!.getAttribute("aria-checked")).toBe("true");
    expect(votes!.querySelector("svg")).toBeTruthy();
    expect(seats!.querySelector("svg")).toBeNull();
    expect((change as HTMLButtonElement).disabled).toBe(true);
    await expectNoA11yViolations(container);
  });

  test("click and arrow keys choose, and one segment is the tab stop", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<SegmentedControl label="Show" options={OPTIONS} defaultValue="votes" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("radio", { name: "Seats" }));
    expect(onValueChange).toHaveBeenLastCalledWith("seats");
    expect(screen.getByRole("radio", { name: "Seats" }).querySelector("svg")).toBeTruthy();
    await user.tab();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Seats" }));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Votes" }));
  });

  test("controlled: the value changes only when the caller changes it", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SegmentedControl label="Show" options={OPTIONS} value="votes" onValueChange={() => {}} />);
    await user.click(screen.getByRole("radio", { name: "Seats" }));
    expect(screen.getByRole("radio", { name: "Votes" }).getAttribute("aria-checked")).toBe("true");
    rerender(<SegmentedControl label="Show" options={OPTIONS} value="seats" onValueChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "Seats" }).querySelector("svg")).toBeTruthy();
  });

  test.each([null, ""])("controlled: %o clears the choice, even after a click", async (none) => {
    const user = userEvent.setup();
    const { rerender } = render(<SegmentedControl label="Show" options={OPTIONS} value="votes" onValueChange={() => {}} />);
    await user.click(screen.getByRole("radio", { name: "Seats" }));
    rerender(<SegmentedControl label="Show" options={OPTIONS} value={none} onValueChange={() => {}} />);
    for (const radio of screen.getAllByRole("radio")) expect(radio.getAttribute("aria-checked")).toBe("false");
  });

  test("a hidden label still names the group", () => {
    render(<SegmentedControl label="Show" labelHidden options={OPTIONS} />);
    expect(screen.getByRole("radiogroup", { name: "Show" })).toBeTruthy();
    expect(screen.queryByText("Show")).toBeNull();
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<SegmentedControl label="Show" options={OPTIONS} defaultValue="votes" />);
    unmount();
  });
});
