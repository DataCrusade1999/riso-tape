"use client";
import { autocompletion, type CompletionContext, completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { EditorState, RangeSet, StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, gutterLineClass, GutterMarker, keymap, lineNumbers, tooltips } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { type Ref, useEffect, useEffectEvent, useImperativeHandle, useLayoutEffect, useRef } from "react";
import type { Kit } from "./kit.mjs";
import { suggest } from "./suggest";
import type { Tip } from "./tips";

// Two inks: weight for the language's own words, the second ink for strings and comments (board W6).
const inks = HighlightStyle.define([
  { tag: [tags.keyword, tags.bool, tags.null], fontWeight: "700" },
  { tag: [tags.string, tags.number], color: "var(--rt-color-text-secondary)" },
  { tag: tags.comment, color: "var(--rt-color-text-secondary)", fontStyle: "italic" },
]);

// Tips (board W7): dots under the words and a bracket beside the line. Both move with the text until the next look.
const setTips = StateEffect.define<Tip[]>();
const words = Decoration.mark({ class: "play-tip-words" });
const beside = new (class extends GutterMarker {
  override elementClass = "play-tip-line";
})();
const tipped = StateField.define<{ marks: DecorationSet; lines: RangeSet<GutterMarker> }>({
  create: () => ({ marks: Decoration.none, lines: RangeSet.empty }),
  update({ marks, lines }, { changes, effects, state }) {
    for (const effect of effects) {
      if (!effect.is(setTips)) continue;
      const tips = effect.value.filter((tip) => tip.to <= state.doc.length);
      return {
        marks: Decoration.set(tips.map((tip) => words.range(tip.from, tip.to)), true),
        lines: RangeSet.of([...new Set(tips.map((tip) => state.doc.lineAt(tip.from).from))].map((from) => beside.range(from)), true),
      };
    }
    return { marks: marks.map(changes), lines: lines.map(changes) };
  },
  provide: (field) => [EditorView.decorations.from(field, (value) => value.marks), gutterLineClass.from(field, (value) => value.lines)],
});

export interface EditorHandle {
  /** Puts the cursor on a line. */
  goTo: (line: number) => void;
}

export interface EditorProps {
  ref?: Ref<EditorHandle>;
  /** For the suggestions, which wait for it: a word typed before it arrives still gets them. */
  loadKit: () => Promise<Kit | null>;
  tips: Tip[];
  value: string;
  onChange: (value: string) => void;
  /** Ctrl or Cmd + Enter. */
  onRun: () => void;
  labelledBy: string;
  describedBy: string;
}

function swatch(name: string) {
  const box = document.createElement("span");
  box.className = "play-swatch";
  box.style.background = `var(${name})`;
  return box;
}

/** CodeMirror in the kit's inks (play.css). Tab leaves it, so a keyboard is never caught. */
export function Editor({ ref, loadKit, tips, value, onChange, onRun, labelledBy, describedBy }: EditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const changed = useEffectEvent(onChange);
  const run = useEffectEvent(onRun);
  const first = useEffectEvent(() => value);
  const suggested = useEffectEvent(async (context: CompletionContext) => {
    const kit = await loadKit();
    return kit && !context.aborted ? suggest(context, kit) : null;
  });

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: first(),
        extensions: [
          keymap.of([{ key: "Mod-Enter", run: () => (run(), true) }, ...completionKeymap, ...defaultKeymap, ...historyKeymap]),
          // Room for the list's shadow at the edge of a phone.
          tooltips({ tooltipSpace: () => ({ top: 0, left: 8, bottom: innerHeight, right: document.documentElement.clientWidth - 8 }) }),
          autocompletion({
            override: [(context) => suggested(context)],
            defaultKeymap: false,
            icons: false,
            addToOptions: [{ position: 90, render: ({ type, label }) => (type === "colour" ? swatch(label) : null) }],
          }),
          tipped,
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

  // Another example, a link or Reset. Before the page paints: a key pressed between the two would be lost.
  useLayoutEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value]);

  useEffect(() => view.current?.dispatch({ effects: setTips.of(tips) }), [tips]);

  useImperativeHandle(ref, () => ({
    goTo(line) {
      const editor = view.current;
      if (!editor || line > editor.state.doc.lines) return;
      editor.dispatch({ selection: { anchor: editor.state.doc.line(line).from }, scrollIntoView: true });
      editor.focus();
    },
  }), []);

  return <div ref={host} className="play-code" />;
}
