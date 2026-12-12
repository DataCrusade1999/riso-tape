// EmptyState, ErrorState and OfflineBar (plan 3.20, batch 7).
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { Button } from "../button/button";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { OfflineBar } from "./offline-bar";

describe("EmptyState", () => {
  test("a named section with a heading, body and one action", async () => {
    const { container } = render(<EmptyState title="No loops yet" body="Loops you start show here." action={<Button>Start a loop</Button>} />);
    expect(screen.getByRole("region", { name: "No loops yet" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "No loops yet" })).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<EmptyState title="Empty" as="h3" />);
    unmount();
  });
});

describe("ErrorState", () => {
  test("focuses its heading once; Try again and home", async () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(<ErrorState title="We couldn't load the loops" body="Check the connection, then try again." onRetry={onRetry} homeHref="/" />);
    const heading = screen.getByRole("heading", { name: "We couldn't load the loops" });
    expect(document.activeElement).toBe(heading);
    expect(container.querySelector(".rt-error-state__strip svg")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Go to the home page" }).getAttribute("href")).toBe("/");
    heading.blur();
    rerender(<ErrorState title="We couldn't load the loops" body="Again." onRetry={onRetry} homeHref="/" />);
    expect(document.activeElement).not.toBe(heading);
    await expectNoA11yViolations(container);
  });

  test("copy details swaps to Copied", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ErrorState title="Error" body="b" code="ERR_LOOP_503" focusOnMount={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Copy details" }));
    expect(writeText).toHaveBeenCalledWith("ERR_LOOP_503");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
  });

  test("not-found has no red strip; focusOnMount false leaves focus", () => {
    const { container } = render(<ErrorState variant="not-found" title="That page is not here." body="Check the address." focusOnMount={false} />);
    expect(container.querySelector(".rt-error-state__strip")).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(<ErrorState title="E" body="b" focusOnMount={false} />);
    await act(async () => {});
    unmount();
  });
});

describe("OfflineBar", () => {
  test("a status with the default message", async () => {
    const { container } = render(<OfflineBar since="14:02" />);
    expect(screen.getByRole("status").textContent).toBe("You are offline. Showing data from 14:02.");
    await expectNoA11yViolations(container);
  });
});
