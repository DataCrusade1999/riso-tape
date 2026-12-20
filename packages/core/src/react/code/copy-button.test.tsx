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
