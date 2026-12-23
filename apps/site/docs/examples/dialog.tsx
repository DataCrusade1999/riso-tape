"use client";
import { Button, ConfirmDialog, Dialog, DialogClose, DialogContent, DialogTrigger, TextField } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <Dialog>
        <DialogTrigger asChild>
          <Button>Rename</Button>
        </DialogTrigger>
        <DialogContent
          size="form"
          title="Rename the loop"
          footer={
            <DialogClose asChild>
              <Button variant="primary">Rename</Button>
            </DialogClose>
          }
        >
          <TextField label="Name" defaultValue="Evening loop" />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        trigger={<Button variant="danger">Delete</Button>}
        title="Delete this loop?"
        consequence="The loop and its history are gone for good."
        confirmLabel="Delete the loop"
        onConfirm={() => {}}
        danger
      />
    </>
  );
}
