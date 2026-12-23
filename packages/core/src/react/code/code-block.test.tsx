// CodeBlock (issue #306).
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { CodeBlock } from "./code-block";

const withClipboard = () => Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  window.getSelection()?.removeAllRanges();
});

describe("CodeBlock", () => {
  test("a caption bar, the code in a focusable region named by the caption, five strip segments", async () => {
    withClipboard();
    const { container } = render(<CodeBlock caption="Install" code={"npm i @example/riso-tape\nnpm run build"} />);
    expect(container.querySelector(".rt-code__bar")?.textContent).toContain("Install");
    const well = screen.getByRole("region", { name: "Install" });
    expect(well.tabIndex).toBe(0);
    expect(well.textContent).toBe("npm i @example/riso-tape\nnpm run build");
    expect(container.querySelectorAll(".rt-code__strip > span")).toHaveLength(5);
    expect(container.querySelector(".rt-code")?.hasAttribute("data-variant")).toBe(false);
    expect(screen.getByRole("button", { name: "Copy" }).getAttribute("aria-describedby")).toBe(container.querySelector(".rt-code__caption")?.id);
    await expectNoA11yViolations(container);
  });

  test("no caption: one row, the copy button at the end of the code, a focusable well with no region role", async () => {
    withClipboard();
    const { container } = render(<CodeBlock code="npm i @example/riso-tape" />);
    expect(container.querySelector(".rt-code__bar")).toBeNull();
    expect(container.querySelector(".rt-code")?.hasAttribute("data-bare")).toBe(true);
    expect(container.querySelector(".rt-code__row")?.lastElementChild?.className).toBe("rt-copy");
    expect(screen.queryByRole("region")).toBeNull();
    expect((container.querySelector(".rt-code__well") as HTMLElement).tabIndex).toBe(0);
    await expectNoA11yViolations(container);
  });

  test("variant: default sets no attribute, alt sets data-variant", () => {
    const { container, rerender } = render(<CodeBlock code="x" />);
    const root = () => container.querySelector(".rt-code") as HTMLElement;
    expect(root().hasAttribute("data-variant")).toBe(false);
    rerender(<CodeBlock code="x" variant="alt" caption="Alt" />);
    expect(root().getAttribute("data-variant")).toBe("alt");
  });

  test("wrap: all of the code in sight, so nothing to scroll and no tab stop", async () => {
    withClipboard();
    const { container } = render(<CodeBlock code="npm i @example/riso-tape" wrap />);
    expect(container.querySelector(".rt-code")?.hasAttribute("data-wrap")).toBe(true);
    expect(container.querySelector(".rt-code__well")?.hasAttribute("tabindex")).toBe(false);
    await expectNoA11yViolations(container);
  });

  test("copy puts the whole code on the clipboard (keyboard)", async () => {
    const user = userEvent.setup();
    render(<CodeBlock caption="Install" code={"a\nb"} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
    await user.keyboard("{Enter}");
    expect(await navigator.clipboard.readText()).toBe("a\nb");
  });

  test("without a clipboard, Select selects the code in the well", async () => {
    render(<CodeBlock caption="Install" code="echo hi" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Select" }));
    });
    expect(window.getSelection()?.toString()).toBe("echo hi");
  });

  test("passes through className and data attributes", () => {
    const { container } = render(<CodeBlock code="x" className="mine" data-testid="cb" />);
    expect(container.querySelector(".rt-code.mine")).toBeTruthy();
    expect(screen.getByTestId("cb")).toBeTruthy();
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<CodeBlock caption="Install" code="npm i" />);
    unmount();
  });
});
