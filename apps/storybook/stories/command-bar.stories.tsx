import { CommandBar, CommandBarButton, type CommandItem, useCommandHotkey } from "@datacrusade1999/riso-tape/react";
import { useState } from "react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/CommandBar", parameters: { layout: "centered" } });

const noop = () => {};
const ITEMS: CommandItem[] = [
  { id: "dns", label: "DNS lookup", group: "Tools", keywords: ["dig", "records"], onSelect: noop },
  { id: "headers", label: "HTTP headers", group: "Tools", keywords: ["curl"], onSelect: noop },
  { id: "tls", label: "TLS certificate", group: "Tools", keywords: ["ssl", "cert"], onSelect: noop },
  { id: "about", label: "About", group: "Pages", onSelect: noop },
  { id: "projects", label: "Projects", group: "Pages", onSelect: noop },
  { id: "theme", label: "Switch theme", group: "Actions", onSelect: noop },
];

function Closed() {
  const [open, setOpen] = useState(false);
  useCommandHotkey(() => setOpen(true));
  return (
    <>
      <CommandBarButton onClick={() => setOpen(true)} />
      <CommandBar open={open} onOpenChange={setOpen} items={ITEMS} suggestions={ITEMS.slice(0, 4)} />
    </>
  );
}

/** The Search button and the hotkeys (Ctrl K, Cmd K, or / outside a field) open it. */
export const Default = meta.story({
  render: () => <Closed />,
});

/** Open from the start, for the look (and the phone sheet at 390px). */
export const Open = meta.story({
  render: () => <CommandBar open onOpenChange={noop} items={ITEMS} suggestions={ITEMS.slice(0, 4)} />,
});

const DOCS: CommandItem[] = [
  { id: "themes", label: "Themes", group: "Pages", note: "Foundations", onSelect: noop },
  { id: "dark", label: "Dark", group: "Sections", note: "Themes", onSelect: noop },
  { id: "one", label: "Dark on one section", group: "Sections", note: "Themes", onSelect: noop },
  { id: "switch", label: "Switch", group: "Components", note: "Choices", onSelect: noop },
];

/** Groups of your own, and a note that says where a result is. */
export const Notes = meta.story({
  render: () => <CommandBar open onOpenChange={noop} items={DOCS} />,
});

/** The search failed: a red fill with a navy word and a triangle; Enter retries. */
export const Failed = meta.story({
  render: () => <CommandBar open onOpenChange={noop} items={ITEMS} state="error" onRetry={noop} />,
});
