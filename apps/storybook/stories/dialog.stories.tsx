import { Button, ConfirmDialog, Dialog, DialogClose, DialogContent, DialogTrigger, TextField } from "@datacrusade1999/riso-tape/react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/Dialog", parameters: { layout: "centered" } });

/** A form dialog: title, description, body and a footer with Cancel and the verb. */
export const Default = meta.story({
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Rename loop</Button>
      </DialogTrigger>
      <DialogContent
        size="form"
        title="Rename loop"
        description="The new name shows everywhere the loop is listed."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button>Rename</Button>
            </DialogClose>
          </>
        }
      >
        <TextField label="Name" defaultValue="loop-prod" />
      </DialogContent>
    </Dialog>
  ),
});

const openDialog = () => (
  <Dialog open>
    <DialogContent title="About this data" description="Numbers refresh every minute.">
      <p>Readouts show the last value the service sent.</p>
    </DialogContent>
  </Dialog>
);

/** Open from the start, for the look (and the phone sheet at 390px). */
export const Open = meta.story({ render: openDialog });

/** ConfirmDialog: Cancel has focus; the danger verb names the action. */
export const Confirm = meta.story({
  render: () => (
    <ConfirmDialog
      trigger={<Button variant="danger">Delete 3 loops</Button>}
      title="Delete 3 loops?"
      consequence="Their logs go too. This can't be undone."
      confirmLabel="Delete 3 loops"
      danger
      onConfirm={() => new Promise((r) => setTimeout(r, 1200))}
    />
  ),
});

/** Typed confirm: the input has focus; the verb stays aria-disabled until "loop-prod" matches. */
export const TypedConfirm = meta.story({
  render: () => (
    <ConfirmDialog
      trigger={<Button variant="danger">Delete loop-prod</Button>}
      title="Delete loop-prod?"
      consequence="The loop stops and can't be restored."
      confirmLabel="Delete loop-prod"
      danger
      typedConfirm={{ value: "loop-prod", lost: "Lost: 12 runs, 3 schedules and every log." }}
      onConfirm={() => new Promise((r) => setTimeout(r, 1200))}
    />
  ),
});

/** A confirm that fails: the dialog stays open with the error block. */
export const ConfirmFails = meta.story({
  render: () => (
    <ConfirmDialog
      open
      title="Archive 2 tools?"
      consequence="You can restore them from the archive."
      confirmLabel="Archive 2 tools"
      errorLabel="Couldn't archive. Check the connection and try again."
      onConfirm={() => Promise.reject(new Error("offline"))}
    />
  ),
});

/** Under Bands. */
export const Bands = meta.story({ globals: { theme: "bands" }, render: openDialog });
