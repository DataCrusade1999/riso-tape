// Dialog and ConfirmDialog (plan 3.12, batch 8).
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/react/axe";
import { setMedia } from "../../../test/react/media";
import { Button } from "../button/button";
import { ConfirmDialog, type ConfirmDialogProps } from "./confirm-dialog";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "./dialog";

describe("Dialog", () => {
  test("labelled by its title, described by its description, focus returns to the trigger", async () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Edit</Button>
        </DialogTrigger>
        <DialogContent
          title="Edit loop"
          description="Change the name."
          footer={
            <DialogClose asChild>
              <Button variant="secondary">Close</Button>
            </DialogClose>
          }
        >
          <p>Body</p>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByRole("button", { name: "Edit" });
    await userEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Edit loop" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.getByText("Change the name.").id).toBe(dialog.getAttribute("aria-describedby"));
    await expectNoA11yViolations(document.body);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  test.each([
    ["Dialog", (open: boolean, set: (open: boolean) => void) => <Dialog open={open} onOpenChange={set}><DialogContent title="T" /></Dialog>],
    ["ConfirmDialog", (open: boolean, set: (open: boolean) => void) => <ConfirmDialog open={open} onOpenChange={set} title="T" consequence="C" confirmLabel="Go" onConfirm={() => {}} />],
  ])("%s with no trigger gives the focus back to what opened it", async (_, dialog) => {
    function Page() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Ask</button>
          {dialog(open, setOpen)}
        </>
      );
    }
    render(<Page />);
    const ask = screen.getByRole("button", { name: "Ask" });
    await userEvent.click(ask);
    expect(ask).not.toBe(document.activeElement);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(ask));
  });

  test("one that isn't modal leaves the focus in the field that was pressed to close it", async () => {
    function Page() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Ask</button>
          <input aria-label="Name" />
          <Dialog modal={false} open={open} onOpenChange={setOpen}><DialogContent title="T" /></Dialog>
        </>
      );
    }
    render(<Page />);
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    const field = screen.getByRole("textbox", { name: "Name" });
    await userEvent.click(field);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // Radix gives the focus back in a timeout.
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(document.activeElement).toBe(field);
  });

  test("size form sets data-size", async () => {
    render(
      <Dialog open>
        <DialogContent size="form" title="T" />
      </Dialog>,
    );
    expect(screen.getByRole("dialog").getAttribute("data-size")).toBe("form");
  });
});

describe("ConfirmDialog", () => {
  const base = { title: "Delete 3 loops?", consequence: "This can't be undone.", confirmLabel: "Delete 3 loops", danger: true };

  test("an alertdialog; focus starts on Cancel; Cancel closes", async () => {
    const onConfirm = vi.fn();
    render(<ConfirmDialog {...base} onConfirm={onConfirm} trigger={<Button>Delete</Button>} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog", { name: "Delete 3 loops?" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
    await expectNoA11yViolations(document.body);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  async function open(props: Partial<ConfirmDialogProps> & { onConfirm: ConfirmDialogProps["onConfirm"] }) {
    render(<ConfirmDialog {...base} {...props} trigger={<Button>Open</Button>} />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    return screen.getByRole("alertdialog");
  }

  test("async confirm: stays open and loading while pending, closes on success", async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    await open({ onConfirm });
    await userEvent.click(screen.getByRole("button", { name: /Delete 3 loops/ }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Delete 3 loops/ }).getAttribute("aria-busy")).toBe("true");
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  test("a rejected confirm stays open with the error block", async () => {
    const onConfirm = vi.fn(() => Promise.reject(new Error("no")));
    await open({ onConfirm, errorLabel: "Couldn't delete. Try again." });
    await userEvent.click(screen.getByRole("button", { name: /Delete 3 loops/ }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't delete. Try again.");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  test("typed confirm: input has focus, the action is aria-disabled until an exact match, Enter confirms", async () => {
    const onConfirm = vi.fn();
    await open({ onConfirm, typedConfirm: { value: "loop-prod", lost: "3 loops and their logs" } });
    const input = screen.getByRole("textbox", { name: /Type loop-prod to confirm/ });
    expect(document.activeElement).toBe(input);
    const action = screen.getByRole("button", { name: /Delete 3 loops/ });
    expect(action.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(action);
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.type(input, "Loop-prod");
    expect(action.getAttribute("aria-disabled")).toBe("true");
    expect(document.querySelector(".rt-dialog__matches")?.textContent).toBe("");
    await userEvent.clear(input);
    await userEvent.type(input, " loop-prod ");
    expect(action.hasAttribute("aria-disabled")).toBe(false);
    expect(document.querySelector(".rt-dialog__matches")?.textContent).toBe("Matches");
    await userEvent.keyboard("{Enter}");
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  test("a controlled close clears the typed confirmation", async () => {
    const props = { ...base, onConfirm: () => {}, typedConfirm: { value: "loop-prod" } };
    const { rerender } = render(<ConfirmDialog {...props} open />);
    await userEvent.type(screen.getByRole("textbox"), "loop-prod");
    rerender(<ConfirmDialog {...props} open={false} />);
    rerender(<ConfirmDialog {...props} open />);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: /Delete 3 loops/ }).getAttribute("aria-disabled")).toBe("true");
  });

  test("DOM button order matches the visual order: Cancel first on desktop, the action first on phones", async () => {
    const { unmount } = render(<ConfirmDialog {...base} open onConfirm={() => {}} />);
    let names = Array.from(screen.getByRole("alertdialog").querySelectorAll(".rt-dialog__footer button")).map((b) => b.textContent);
    expect(names[0]).toBe("Cancel");
    unmount();
    setMedia("(max-width: 600px)", true);
    render(<ConfirmDialog {...base} open onConfirm={() => {}} />);
    names = Array.from(screen.getByRole("alertdialog").querySelectorAll(".rt-dialog__footer button")).map((b) => b.textContent);
    expect(names[1]).toBe("Cancel");
    setMedia("(max-width: 600px)", false);
  });
});
