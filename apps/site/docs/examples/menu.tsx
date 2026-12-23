"use client";
import { ConfirmDialog, Menu, MenuActions, MenuChoice } from "@datacrusade1999/riso-tape/react";
import { useState } from "react";

export default function Example() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Menu label="Sort">
        <MenuChoice
          label="Sort by"
          defaultValue="new"
          options={[
            { value: "new", label: "Newest first" },
            { value: "old", label: "Oldest first" },
            { value: "name", label: "By name" },
          ]}
        />
      </Menu>
      <Menu label="More">
        <MenuActions items={[{ label: "Copy link", onSelect: () => {} }, { label: "Duplicate", onSelect: () => {} }]} />
        <MenuActions items={[{ label: "Delete loop", destructive: true, onSelect: () => setAsking(true) }]} />
      </Menu>
      <ConfirmDialog open={asking} onOpenChange={setAsking} title="Delete this loop?" consequence="The loop and its history are gone for good." confirmLabel="Delete the loop" onConfirm={() => {}} danger />
    </>
  );
}
