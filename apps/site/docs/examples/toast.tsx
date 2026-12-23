"use client";
import { Button, ToastProvider, useToast } from "@datacrusade1999/riso-tape/react";

function Save() {
  const toast = useToast();
  return (
    <Button
      onClick={() => {
        const id = toast.working({ title: "Saving the loop" });
        setTimeout(() => toast.done(id, { title: "Loop saved" }), 1500);
      }}
    >
      Save
    </Button>
  );
}

export default function Example() {
  return (
    <ToastProvider>
      <Save />
    </ToastProvider>
  );
}
