import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { setMedia } from "../../../test/react/media";
import { CommandBar, CommandBarButton, type CommandItem, useBackToClose } from "./command-bar";
import { useCommandHotkey } from "./use-command-hotkey";

// Unmounting an open phone bar queues an async history.back(); let any queued one land first.
const settleHistory = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

const items = (onSelect = vi.fn()): CommandItem[] => [
  { id: "dns", label: "DNS lookup", group: "Tools", keywords: ["dig"], onSelect },
  { id: "headers", label: "HTTP headers", group: "Tools", onSelect },
  { id: "about", label: "About", group: "Pages", onSelect },
  { id: "theme", label: "Switch theme", group: "Actions", onSelect },
];

describe("CommandBar", () => {
  test("a dialog with a combobox, grouped options, and no axe violations", async () => {
    render(<CommandBar open onOpenChange={() => {}} items={items()} />);
    const dialog = screen.getByRole("dialog", { name: "Search" });
    expect(screen.getByRole("combobox")).toBeTruthy();
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(screen.getByText("Tools")).toBeTruthy();
    await expectNoA11yViolations(dialog);
  });

  test("groups of your own follow the known ones, and a note sits beside the label", () => {
    const own: CommandItem[] = [
      { id: "dark", label: "Dark", group: "Sections", note: "Themes", onSelect: () => {} },
      { id: "button", label: "Button", group: "Components", onSelect: () => {} },
      { id: "colour", label: "Colour", group: "Pages", onSelect: () => {} },
    ];
    render(<CommandBar open onOpenChange={() => {}} items={own} />);
    expect([...document.querySelectorAll("[cmdk-group-heading]")].map((h) => h.textContent)).toEqual(["Pages", "Sections", "Components"]);
    expect(screen.getByRole("option", { name: /Dark\s*Themes/ })).toBeTruthy();
  });

  test("typing filters by label and keyword; Enter selects and closes", async () => {
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    render(<CommandBar open onOpenChange={onOpenChange} items={items(onSelect)} />);
    await userEvent.type(screen.getByRole("combobox"), "dig");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("no match shows the empty state", async () => {
    render(<CommandBar open onOpenChange={() => {}} items={items()} />);
    await userEvent.type(screen.getByRole("combobox"), "zzzz");
    expect(screen.getByText("No matching command")).toBeTruthy();
  });

  test("the error state shows a word and Enter retries", async () => {
    const onRetry = vi.fn();
    render(<CommandBar open onOpenChange={() => {}} items={items()} state="error" onRetry={onRetry} />);
    expect(screen.getByRole("alert").textContent).toContain("Search failed. Press Enter to retry.");
    await userEvent.type(screen.getByRole("combobox"), "{Enter}");
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("Esc closes", async () => {
    const onOpenChange = vi.fn();
    render(<CommandBar open onOpenChange={onOpenChange} items={items()} />);
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("on a phone an empty query shows the suggestions", () => {
    setMedia("(max-width: 600px)", true);
    const all = items();
    render(<CommandBar open onOpenChange={() => {}} items={all} suggestions={all.slice(0, 2)} />);
    expect(screen.getByText("Suggested")).toBeTruthy();
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  test("on a phone a downward swipe on the handle closes it", () => {
    setMedia("(max-width: 600px)", true);
    const onOpenChange = vi.fn();
    render(<CommandBar open onOpenChange={onOpenChange} items={items()} />);
    const handle = document.querySelector(".rt-command__handle") as HTMLElement;
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 200, pointerId: 1 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("on a phone a selection that navigates with pushState leaves no entry behind", async () => {
    await settleHistory();
    setMedia("(max-width: 600px)", true);
    window.history.replaceState({ page: "before" }, "");
    const onSelect = vi.fn(() => window.history.pushState({ page: "after" }, ""));
    function Harness() {
      const [open, setOpen] = useState(true);
      return <CommandBar open={open} onOpenChange={setOpen} items={items(onSelect)} />;
    }
    render(<Harness />);
    expect(window.history.state).toEqual({ rtCommand: true });
    await userEvent.click(screen.getByRole("option", { name: "DNS lookup" }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.history.state).toEqual({ page: "after" });
    // One Back returns to the page the bar was opened on, not to a duplicate entry.
    await act(async () => {
      const popped = new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }));
      window.history.back();
      await popped;
    });
    expect(window.history.state).toEqual({ page: "before" });
  });

  test("CommandBarButton shows the key hint", () => {
    render(<CommandBarButton />);
    expect(screen.getByRole("button", { name: /Search/ }).textContent).toContain("Ctrl K");
  });
});

describe("useCommandHotkey", () => {
  test("Ctrl K and / open; / inside a field does not", async () => {
    const onOpen = vi.fn();
    renderHook(() => useCommandHotkey(onOpen));
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(onOpen).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("/");
    expect(onOpen).toHaveBeenCalledTimes(2);
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    await userEvent.keyboard("/");
    expect(onOpen).toHaveBeenCalledTimes(2);
    input.remove();
  });

  test("two of them open one, and a key that an editor has used opens none (#399)", async () => {
    const [first, second] = [vi.fn(), vi.fn()];
    renderHook(() => useCommandHotkey(first));
    renderHook(() => useCommandHotkey(second));
    await userEvent.keyboard("{Control>}k{/Control}");
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0]);
    const editor = document.createElement("div");
    editor.tabIndex = 0;
    editor.addEventListener("keydown", (e) => e.preventDefault());
    document.body.append(editor);
    editor.focus();
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(first).toHaveBeenCalledOnce();
    editor.remove();
  });
});

describe("useBackToClose", () => {
  test("pushes an entry; back closes; closing otherwise takes the entry off", () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const close = vi.fn();
    const { rerender } = renderHook(({ on }) => useBackToClose(on, close), { initialProps: { on: true } });
    expect(window.history.state).toEqual({ rtCommand: true });
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(close).toHaveBeenCalledOnce();
    rerender({ on: false });
    expect(back).not.toHaveBeenCalled();

    rerender({ on: true });
    rerender({ on: false });
    expect(back).toHaveBeenCalledOnce();
    back.mockRestore();
  });

  test("closing while a pick waits for its popstate still runs the pick, with one Back", async () => {
    await settleHistory();
    const close = vi.fn();
    const pick = vi.fn();
    const { result, rerender } = renderHook(({ on }) => useBackToClose(on, close), { initialProps: { on: true } });
    const back = vi.spyOn(window.history, "back");
    act(() => result.current(pick));
    rerender({ on: false });
    expect(back).toHaveBeenCalledOnce();
    await waitFor(() => expect(pick).toHaveBeenCalledOnce());
    // Nothing is left pending: the next pick goes through.
    rerender({ on: true });
    const next = vi.fn();
    act(() => result.current(next));
    await waitFor(() => expect(next).toHaveBeenCalledOnce());
    back.mockRestore();
  });
  test("Escape returns focus to the button that opened it", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <CommandBarButton onClick={() => setOpen(true)} />
          <CommandBar open={open} onOpenChange={setOpen} items={items()} />
        </>
      );
    }
    render(<Harness />);
    const button = screen.getByRole("button", { name: /Search/ });
    await user.click(button);
    expect(screen.getByRole("dialog")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});
