import { Button, ToastProvider, type ToastProviderProps, useToast } from "@datacrusade1999/riso-tape/react";
import { useEffect, useRef } from "react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/Toast", parameters: { layout: "fullscreen" } });

/** Raises the three kinds once on mount: Working, Done with Undo, and the error with Retry. */
function Stack() {
  const toast = useToast();
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    toast.working({ title: "Working: exporting 3 tracks" });
    toast.show({ kind: "done", title: "Done. Loop saved.", undo: { run: () => {} } });
    toast.show({
      kind: "error",
      title: "Couldn't save the loop.",
      description: "The connection dropped.",
      retry: (id) => {
        toast.working({ title: "Retrying", id });
        setTimeout(() => toast.done(id, { title: "Done. Loop saved." }), 2500);
      },
    });
  }, [toast]);
  return <p style={{ margin: 24 }}>Toasts sit top right on desktop and at the bottom on phones. F8 jumps to them.</p>;
}

const stack = (props: Omit<ToastProviderProps, "children"> = {}) => (
  <ToastProvider {...props}>
    <Stack />
  </ToastProvider>
);

/** The picked error look (B): paper with a red head. Retry turns the same toast into Retrying, then Done. */
export const Default = meta.story({ render: () => stack() });

/** Opt-in look A: the whole toast in the failure colour. */
export const ErrorSlab = meta.story({ render: () => stack({ errorLook: "slab" }) });

/** Opt-in look C: navy like Done with a red Failed chip and a red shadow. */
export const ErrorBadge = meta.story({ render: () => stack({ errorLook: "badge" }) });

/** Bands: a panel with a coral head and the two-layer shadow; Done is teal; the bar is the band fill. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => stack() });

/** Bands, opt-in look A: a coral slab. */
export const BandsErrorSlab = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => stack({ errorLook: "slab" }) });

/** Bands, opt-in look C: a paper toast with a tilted coral Failed sticker. */
export const BandsErrorBadge = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => stack({ errorLook: "badge" }) });

function Flow() {
  const toast = useToast();
  const save = (fail: boolean) => {
    const id = toast.working({ title: "Saving the loop" });
    setTimeout(() => {
      if (!fail) {
        toast.done(id, { title: "Done. Loop saved.", undo: { run: () => {} } });
        return;
      }
      toast.show({
        id,
        kind: "error",
        title: "Couldn't save the loop.",
        description: "The connection dropped.",
        retry: () => {
          toast.working({ title: "Retrying", id });
          setTimeout(() => toast.done(id, { title: "Done. Loop saved." }), 1500);
        },
      });
    }, 1500);
  };
  const saveTwo = () => {
    toast.show({ kind: "done", title: "Loop saved." });
    setTimeout(() => toast.show({ kind: "done", title: "Tape named." }), 100);
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, margin: 24 }}>
      <Button onClick={() => save(false)}>Save</Button>
      <Button variant="secondary" onClick={() => save(true)}>
        Save, and fail
      </Button>
      <Button variant="secondary" onClick={saveTwo}>
        Save two
      </Button>
    </div>
  );
}

/** Working turns into Done, or into the error, in place under one id; Retry runs the flow again. Save two raises two toasts 100ms apart. */
export const Flowing = meta.story({
  render: () => (
    <ToastProvider>
      <Flow />
    </ToastProvider>
  ),
});
