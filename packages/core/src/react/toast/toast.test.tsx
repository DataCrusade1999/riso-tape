// Toast (plan 3.11, DESIGN.md 3.9, board B22).
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { expectCleanHydration } from "../../../test/react/ssr";
import { useFakeTimers } from "../../../test/react/timers";
import { type ToastApi, ToastProvider, type ToastProviderProps, useToast } from "./toast";

function setup(props: Omit<ToastProviderProps, "children"> = {}) {
  let api!: ToastApi;
  function Grab() {
    api = useToast();
    return <button type="button">Elsewhere</button>;
  }
  const view = render(
    <ToastProvider {...props}>
      <Grab />
    </ToastProvider>,
  );
  return { view, api: () => api };
}

/** On the toast itself, not in the live region. */
const TITLE = { selector: ".rt-toast__title" };
const toasts = () => document.querySelectorAll(".rt-toast[data-state='open']");

afterEach(() => {
  vi.useRealTimers();
});

describe("Toast", () => {
  test("Working turns into Done in place under one id, and Done leaves after 5s", async () => {
    const { advance } = useFakeTimers();
    const { api } = setup();
    let id = "";
    act(() => {
      id = api().working({ title: "Saving the loop" });
    });
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]?.getAttribute("data-kind")).toBe("working");
    await advance(60_000);
    expect(toasts()).toHaveLength(1);

    act(() => api().done(id, { title: "Done. Loop saved." }));
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]?.getAttribute("data-kind")).toBe("done");
    expect(document.querySelector('.rt-visually-hidden[aria-live="polite"]')?.textContent).toContain("Done. Loop saved.");

    await advance(4_900);
    expect(toasts()).toHaveLength(1);
    await advance(200);
    expect(toasts()).toHaveLength(0);
  });

  // A live region has to be there before its text: Firefox with NVDA does not speak one that arrives with
  // the toast, which is how Radix announces (#249).
  test("each toast is spoken once, from the regions that are always there", async () => {
    const { advance } = useFakeTimers();
    const { api } = setup();
    const region = (kind: string) => document.querySelector(`.rt-visually-hidden[aria-live="${kind}"]`);
    const [polite, assertive] = [region("polite"), region("assertive")];
    const spoken = () => Array.from(document.querySelectorAll(":not([hidden]) > [aria-live] > *"), (el) => el.textContent);

    act(() => void api().working({ title: "Saving the loop", id: "a" }));
    await advance(100);
    expect(spoken()).toEqual(["Saving the loop"]);
    expect(polite?.textContent).toContain("Saving the loop");

    act(() => {
      api().show({ kind: "done", title: "Loop saved.", id: "b", undo: { run: () => {} } });
      api().show({ kind: "error", title: "Couldn't save the tape.", description: "It is full.", id: "c", retry: () => {} });
      api().done("a", { title: "Done." });
    });
    await advance(100);
    // Each is an element of its own, and "Saving the loop", 200ms old, is still there for the reader to say.
    expect(spoken()).toEqual(["Saving the loop", "Loop saved.", "Done.", "Couldn't save the tape. It is full."]);
    expect(assertive?.textContent).toBe("Couldn't save the tape. It is full.");

    // The words go once they are said, so nobody reading the page finds an old message at its end.
    await advance(1000);
    expect(spoken()).toEqual([]);

    // The same id again after its toast was closed.
    act(() => api().dismiss("a"));
    act(() => void api().working({ title: "Saving again", id: "a" }));
    await advance(100);
    expect(spoken()).toEqual(["Saving again"]);
  });

  test("a Done toast turned back into Working no longer times out", async () => {
    const { advance } = useFakeTimers();
    const { api } = setup();
    act(() => {
      api().show({ kind: "done", title: "Saved.", id: "a" });
    });
    await advance(1_000);
    act(() => {
      api().working({ title: "Saving again", id: "a" });
    });
    await advance(10_000);
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]?.getAttribute("data-kind")).toBe("working");
  });

  test("an error stays, and Retry keeps the same toast for the Working step", async () => {
    const { advance } = useFakeTimers();
    const { api } = setup();
    const retry = vi.fn((id: string) => api().working({ title: "Retrying", id }));
    act(() => {
      api().show({ kind: "error", title: "Couldn't save the loop.", description: "The connection dropped.", retry });
    });
    await advance(60_000);
    expect(toasts()).toHaveLength(1);
    expect(screen.getByText("Failed")).toBeTruthy();

    // user-event's own delays stall under fake timers; the hour has passed, so real time from here.
    vi.useRealTimers();
    await userEvent.setup().click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]?.getAttribute("data-kind")).toBe("working");
    expect(toasts()[0]?.querySelector(".rt-toast__title")?.textContent).toBe("Retrying");
    // Announced once by the provider's polite region, as Radix only announces at mount.
    expect(document.querySelector('.rt-visually-hidden[aria-live="polite"]')?.textContent).toContain("Retrying");
  });

  test("pressing Retry keeps the focus on the toast, not lost to the page (#249)", async () => {
    const user = userEvent.setup();
    const { api } = setup();
    act(() => {
      api().show({ kind: "error", title: "Couldn't save the loop.", retry: (id) => api().working({ title: "Retrying", id }) });
    });
    screen.getByRole("button", { name: "Retry" }).focus();
    await user.keyboard("{Enter}");
    expect(toasts()[0]?.getAttribute("data-kind")).toBe("working");
    expect(document.activeElement).toBe(toasts()[0]);
  });

  test("a toast that changes elsewhere does not take the focus (#249)", () => {
    const { api } = setup();
    act(() => {
      api().show({ kind: "error", title: "Couldn't save the loop.", id: "a", retry: () => {} });
    });
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    act(() => {
      api().working({ title: "Retrying", id: "a" });
    });
    expect(document.activeElement).toBe(elsewhere);
  });

  test("a failed undo says so, tells the caller, and Retry runs it again (#299)", async () => {
    const user = userEvent.setup();
    const broken = new Error("offline");
    const run = vi.fn().mockRejectedValueOnce(broken).mockResolvedValueOnce(undefined);
    const onError = vi.fn();
    const { api } = setup();
    act(() => {
      api().show({ kind: "done", title: "Loop deleted.", undo: { run, onError } });
    });
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByText("Couldn't undo that.", TITLE)).toBeTruthy();
    expect(onError).toHaveBeenCalledWith(broken);
    expect(screen.queryByText("Undone.", TITLE)).toBeNull();
    // Radix turns pointer events back on in the effect after the new toast mounts.
    await waitFor(() => expect(getComputedStyle(screen.getByRole("region")).pointerEvents).not.toBe("none"));
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(run).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("Undone.", TITLE)).toBeTruthy();
    expect(screen.queryByText("Couldn't undo that.", TITLE)).toBeNull();
  });

  test("Undo runs the inverse, then shows Undone", async () => {
    const user = userEvent.setup();
    const { api } = setup();
    const run = vi.fn();
    act(() => {
      api().show({ kind: "done", title: "Loop deleted.", undo: { run } });
    });
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(run).toHaveBeenCalledOnce();
    expect(await screen.findByText("Undone.", TITLE)).toBeTruthy();
  });

  test("at most three: the oldest non-error goes, errors stay, a new toast is never the one dropped", () => {
    const { api } = setup();
    act(() => {
      api().show({ kind: "done", title: "One" });
      api().show({ kind: "done", title: "Two" });
      api().show({ kind: "done", title: "Three" });
      api().show({ kind: "done", title: "Four" });
    });
    expect([...toasts()].map((t) => t.querySelector(".rt-toast__title")?.textContent)).toEqual(["Four", "Three", "Two"]);

    act(() => {
      for (const t of ["E1", "E2", "E3"]) api().show({ kind: "error", title: t });
      api().working({ title: "New" });
    });
    const titles = [...toasts()].map((t) => t.querySelector(".rt-toast__title")?.textContent);
    expect(titles).toContain("New");
    expect(titles).toEqual(expect.arrayContaining(["E1", "E2", "E3"]));
  });

  test("newest on top when toasts arrive one at a time", () => {
    const { api } = setup();
    act(() => {
      api().show({ kind: "done", title: "First" });
    });
    act(() => {
      api().show({ kind: "error", title: "Second" });
    });
    act(() => {
      api().working({ title: "Third" });
    });
    const shown = [...toasts()]
      .sort((a, b) => Number((a as HTMLElement).style.order) - Number((b as HTMLElement).style.order))
      .map((t) => t.querySelector(".rt-toast__title")?.textContent);
    expect(shown).toEqual(["Third", "Second", "First"]);
  });

  test("the region is named with its hotkey, and F8 focuses it", async () => {
    const { api } = setup();
    act(() => {
      api().show({ kind: "done", title: "Saved." });
    });
    const region = screen.getByRole("region", { name: "Notifications (F8)" });
    // Radix matches event.code, which user-event leaves empty for F8.
    fireEvent.keyDown(document, { key: "F8", code: "F8" });
    expect(region.contains(document.activeElement)).toBe(true);
  });

  test.each(["head", "slab", "badge"] as const)("the %s error look has no axe violations", async (errorLook) => {
    const { api, view } = setup({ errorLook });
    act(() => {
      api().show({ kind: "error", title: "Couldn't save the loop.", description: "The connection dropped.", retry: () => {} });
      api().working({ title: "Exporting 3 tracks" });
      api().show({ kind: "done", title: "Loop saved.", undo: { run: () => {} } });
    });
    await expectNoA11yViolations(view.container.ownerDocument.body);
  });

  test("hydrates cleanly", async () => {
    const { unmount } = await expectCleanHydration(
      <ToastProvider>
        <p>Page</p>
      </ToastProvider>,
    );
    unmount();
  });
});
