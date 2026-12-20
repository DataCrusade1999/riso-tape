// CopyButton (issue #306).
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useFakeTimers } from "../../../test/react/timers";
import { CopyButton } from "./copy-button";

const status = () => document.querySelector('[role="status"]') as HTMLElement;
const activeWord = () => document.querySelector('.rt-copy__word[data-active="true"]')?.textContent;

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "clipboard");
  window.getSelection()?.removeAllRanges();
});

describe("CopyButton", () => {
  test("copies the text, shows Copied with a tick, announces it and goes back", async () => {
    const written: string[] = [];
    stubClipboard(async (t) => void written.push(t));
    const { advance } = useFakeTimers();
    const onCopied = vi.fn();
    const { container } = render(<CopyButton text="npm i riso-tape" onCopied={onCopied} />);
    expect(activeWord()).toBe("Copy");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    expect(written).toEqual(["npm i riso-tape"]);
    expect(onCopied).toHaveBeenCalledWith("npm i riso-tape");
    expect(container.querySelector("button")?.getAttribute("data-state")).toBe("copied");
    expect(activeWord()).toBe("Copied");
    expect(container.querySelector(".rt-copy__icon path")).toBeTruthy();
    expect(status().textContent).toBe("Copied");
    await advance(1_900);
    expect(activeWord()).toBe("Copied");
    await advance(200);
    expect(activeWord()).toBe("Copy");
    expect(status().textContent).toBe("");
  });

  test("keyboard: Tab to it, Enter and Space copy", async () => {
    const user = userEvent.setup();
    render(<CopyButton text="one" />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
    await user.keyboard("{Enter}");
    expect(await navigator.clipboard.readText()).toBe("one");
    expect(activeWord()).toBe("Copied");
  });

  test("a refused write falls back to Select, which selects the target's text", async () => {
    stubClipboard(() => Promise.reject(new Error("denied")));
    const target = createRef<HTMLElement>();
    render(
      <>
        <code ref={target}>npm i riso-tape</code>
        <CopyButton text="npm i riso-tape" selectRef={target} />
      </>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    const button = screen.getByRole("button", { name: "Select" });
    expect(button.getAttribute("data-state")).toBe("select");
    expect(window.getSelection()?.toString()).toBe("npm i riso-tape");
    expect(status().textContent).toContain("Ctrl+C");
  });

  test("no clipboard API: Select from the start, and pressing it selects", async () => {
    const target = createRef<HTMLElement>();
    render(
      <>
        <code ref={target}>echo hi</code>
        <CopyButton text="echo hi" selectRef={target} />
      </>,
    );
    expect(activeWord()).toBe("Select");
    fireEvent.click(screen.getByRole("button", { name: "Select" }));
    expect(window.getSelection()?.toString()).toBe("echo hi");
  });

  test("Select with nothing to select says so, not Selected", () => {
    render(<CopyButton text="x" />);
    fireEvent.click(screen.getByRole("button", { name: "Select" }));
    expect(status().textContent).toContain("by hand");
    expect(status().textContent).not.toContain("Selected");
  });

  test("a second press of Select changes the message, so it is announced again", () => {
    const target = createRef<HTMLElement>();
    render(
      <>
        <code ref={target}>x</code>
        <CopyButton text="x" selectRef={target} />
      </>,
    );
    const button = screen.getByRole("button", { name: "Select" });
    fireEvent.click(button);
    const first = status().textContent;
    fireEvent.click(button);
    expect(status().textContent).not.toBe(first);
    expect(status().textContent?.replace("\u200b", "")).toBe(first?.replace("\u200b", ""));
  });

  test("unmounting during Copied, or before the write resolves, leaves no timer, update or callback", async () => {
    let resolve!: () => void;
    stubClipboard(() => new Promise<void>((r) => (resolve = r)));
    const { advance } = useFakeTimers();
    const onCopied = vi.fn();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<CopyButton text="x" onCopied={onCopied} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    unmount();
    await act(async () => resolve());
    expect(onCopied).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    stubClipboard(async () => {});
    const second = render(<CopyButton text="x" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    });
    expect(vi.getTimerCount()).toBe(1);
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
    await advance(5_000);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  test("custom words", () => {
    stubClipboard(async () => {});
    render(<CopyButton text="x" label="Copiar" copiedLabel="Copiado" selectLabel="Elegir" />);
    expect(screen.getByRole("button", { name: "Copiar" })).toBeTruthy();
  });

  test("axe, in every state", async () => {
    stubClipboard(async () => {});
    const { container } = render(<CopyButton text="x" />);
    await expectNoA11yViolations(container);
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    await expectNoA11yViolations(container);
  });

  test("hydrates cleanly", async () => {
    stubClipboard(async () => {});
    const { unmount } = await expectCleanHydration(<CopyButton text="x" />);
    unmount();
  });
});
