"use client";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useEffectEvent, useRef } from "react";

// Two inks: weight for the language's own words, the second ink for strings and comments (board W6).
const inks = HighlightStyle.define([
  { tag: [tags.keyword, tags.bool, tags.null], fontWeight: "700" },
  { tag: [tags.string, tags.number], color: "var(--rt-color-text-secondary)" },
  { tag: tags.comment, color: "var(--rt-color-text-secondary)", fontStyle: "italic" },
]);

export interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Ctrl or Cmd + Enter. */
  onRun: () => void;
  labelledBy: string;
  describedBy: string;
}

/** CodeMirror in the kit's inks (play.css). Tab leaves it, so a keyboard is never caught. */
export function Editor({ value, onChange, onRun, labelledBy, describedBy }: EditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const changed = useEffectEvent(onChange);
  const run = useEffectEvent(onRun);
  const first = useEffectEvent(() => value);

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: first(),
        extensions: [
          keymap.of([{ key: "Mod-Enter", run: () => (run(), true) }, ...defaultKeymap, ...historyKeymap]),
          lineNumbers(),
          history(),
          indentOnInput(),
          bracketMatching(),
          javascript({ jsx: true, typescript: true }),
          syntaxHighlighting(inks),
          EditorView.contentAttributes.of({ tabindex: "0", "aria-labelledby": labelledBy, "aria-describedby": describedBy }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) changed(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
  }, [labelledBy, describedBy]);

  // Another example, a link or Reset.
  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value]);

  return <div ref={host} className="play-code" />;
}
