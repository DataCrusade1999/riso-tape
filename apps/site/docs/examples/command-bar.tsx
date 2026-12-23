"use client";
import { useState } from "react";
import { CommandBar, CommandBarButton, useCommandHotkey } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  const [open, setOpen] = useState(false);
  useCommandHotkey(() => setOpen(true));
  return (
    <>
      <CommandBarButton onClick={() => setOpen(true)} />
      <CommandBar
        open={open}
        onOpenChange={setOpen}
        items={[
          { id: "looper", label: "Looper", group: "Tools", onSelect: () => {} },
          { id: "about", label: "About", group: "Pages", onSelect: () => {} },
        ]}
      />
    </>
  );
}
