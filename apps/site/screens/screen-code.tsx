"use client";
import { useId, useState } from "react";
import { Button, CodeBlock } from "@datacrusade1999/riso-tape/react";

/** "See the code" under a screen: opens the screen's own source, with a copy button. */
export function ScreenCode({ name, source }: { name: string; source: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="site-code">
      <Button
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        icon={
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d={open ? "M4 13l6-6 6 6" : "M4 7l6 6 6-6"} fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        }
      >
        See the code
      </Button>
      <div id={id} hidden={!open}>
        <CodeBlock caption={name} code={source} />
      </div>
    </div>
  );
}
