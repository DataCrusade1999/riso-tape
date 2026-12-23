"use client";
import { CommandBar, CommandBarButton, type CommandItem, useCommandHotkey } from "@datacrusade1999/riso-tape/react";
import { useState } from "react";
import type { SearchEntry } from "../docs/search-entries";

const SUGGESTED = ["/docs/start/", "/docs/colour/", "/docs/themes/", "/docs/tokens/"];

// Closing the bar puts the focus back on the button. A section on this page waits for that, so that Tab goes on from the section.
const go = (href: string) => setTimeout(() => window.location.assign(href), 50);

/** The search in every header (board W9, #384): the docs, by page, section and component. */
export function Search() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  async function load() {
    try {
      const response = await fetch("/search.json");
      if (!response.ok) throw new Error(String(response.status));
      setEntries(await response.json());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  function show() {
    setOpen(true);
    if (!entries) void load();
  }
  useCommandHotkey(show);

  const items = (entries ?? []).map(({ href, label, group, note, keywords }): CommandItem => ({ id: `${label}, ${note ?? group}`, label, group, note, keywords, onSelect: () => go(href) }));
  return (
    <>
      <CommandBarButton className="site-search" aria-keyshortcuts="Control+K" onClick={show}>
        <span className="site-search__face">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span className="site-search__word">
            Search<span className="rt-visually-hidden"> the docs</span>
          </span>
        </span>
      </CommandBarButton>
      <CommandBar
        open={open}
        onOpenChange={setOpen}
        items={items}
        suggestions={items.filter((_, i) => SUGGESTED.includes(entries![i]!.href))}
        state={failed && !entries ? "error" : "ready"}
        onRetry={() => void load()}
        label="Search the docs"
        placeholder="Search the docs"
        emptyTitle={entries ? "Nothing with that name" : "Loading the list"}
        emptyBody={entries ? "Try a component, a page or a word from a heading." : "It takes a moment the first time."}
      />
    </>
  );
}
