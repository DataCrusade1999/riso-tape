import { type Completion, type CompletionContext, type CompletionResult, pickedCompletion, startCompletion } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import type { ChangeSpec } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import type { Kit, Prop } from "./kit.mjs";

const REACT = "@datacrusade1999/riso-tape/react";

/** A comment as spaces, so every place in the code stays where it is. */
const blank = (comment: string) => comment.replace(/./g, " ");

/** The edit that imports a name from the package, or null when the code has it already. */
export function importOf(code: string, name: string): { from: number; insert: string } | null {
  const found = /^[ \t]*import\s*\{([^}]*)\}\s*from\s*["']@datacrusade1999\/riso-tape\/react["']/m.exec(code.replace(/\/\*[^]*?\*\//g, blank));
  if (!found) return { from: 0, insert: `import { ${name} } from "${REACT}";\n` };
  const names = found[1]!.replace(/\/\/.*/g, blank);
  if (names.split(",").some((n) => n.trim() === name)) return null;
  const used = names.trimEnd();
  const from = found.index + found[0].indexOf("{") + 1 + used.length;
  return { from, insert: `${used === "" ? "" : used.endsWith(",") ? "" : ","} ${name}${names.trim() === "" ? " " : ""}` };
}

/** Follows var() to a value a person can read. */
export function valueOf(name: string, variables: Kit["variables"], depth = 0): string {
  const value = variables[name]?.[0] ?? "";
  const next = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)?.[1];
  return next && depth < 8 ? valueOf(next, variables, depth + 1) : value;
}
export const isColour = (value: string) => /^(#|rgba?\(|hsla?\(|oklch\(|color\()/.test(value);

function insert(view: EditorView, completion: Completion, changes: ChangeSpec[], cursor: number) {
  const set = view.state.changes(changes);
  view.dispatch({ changes: set, selection: { anchor: cursor }, annotations: pickedCompletion.of(completion), userEvent: "input.complete", scrollIntoView: true });
}

function component(name: string, doc: string): Completion {
  return {
    label: name,
    info: doc || undefined,
    apply: (view, completion, from, to) => {
      const add = importOf(view.state.doc.toString(), name);
      insert(view, completion, [{ from, to, insert: name }, ...(add ? [add] : [])], from + name.length + (add && add.from <= from ? add.insert.length : 0));
    },
  };
}

function prop({ name, type, doc, values }: Prop): Completion {
  const yes = /^(boolean|true|false)$/.test(type);
  const text = yes ? name : values || type === "string" ? `${name}=""` : `${name}={}`;
  return {
    label: name,
    detail: type.length > 32 ? `${type.slice(0, 31)}…` : type,
    info: doc || undefined,
    apply: (view, completion, from, to) => {
      insert(view, completion, [{ from, to, insert: text }], from + text.length - (yes ? 0 : 1));
      if (values) startCompletion(view);
    },
  };
}

function above(node: SyntaxNode | null, ...names: string[]): SyntaxNode | null {
  while (node && !names.includes(node.name)) node = node.parent;
  return node;
}

/** What fits at the cursor: a variable, a component, one of its props, or a word that prop takes. */
export function suggest(context: CompletionContext, kit: Kit): CompletionResult | null {
  const { state, pos } = context;
  const text = (node: { from: number; to: number }) => state.sliceDoc(node.from, node.to);

  const node = syntaxTree(state).resolveInner(pos, -1);
  const variable = context.matchBefore(/--[\w-]*/);
  // In a string or a comment: elsewhere it is `i--`.
  if (variable && /String|Comment|JSXAttributeValue/.test(node.name)) {
    const inside = /var\(\s*$/.test(state.sliceDoc(Math.max(0, variable.from - 8), variable.from));
    const closed = /^[\w-]*\s*[,)]/.test(state.sliceDoc(pos, pos + 80));
    const options = Object.keys(kit.variables).map((name) => {
      const value = valueOf(name, kit.variables);
      return { label: name, type: isColour(value) ? "colour" : undefined, detail: isColour(value) || value.length > 24 ? undefined : value, apply: inside ? name + (closed ? "" : ")") : `var(${name})` };
    });
    return { from: variable.from, options, validFor: /^--[\w-]*$/ };
  }

  const word = context.matchBefore(/[\w-]*/)!;
  const before = state.sliceDoc(Math.max(0, word.from - 2), word.from);

  const imports = above(node, "ImportDeclaration");
  if (imports) {
    if (!above(node, "ImportGroup") || !text(imports).includes(REACT) || (word.from === word.to && !context.explicit)) return null;
    return { from: word.from, options: kit.names.map((name) => ({ label: name, info: kit.components[name]?.doc || undefined })), validFor: /^\w*$/ };
  }

  // `<Pan`, but not `useState<Pan` or `a < b`.
  if (/(^|[^\w)\]])<$/.test(before)) {
    return { from: word.from, options: Object.entries(kit.components).map(([name, { doc }]) => component(name, doc)), validFor: /^\w*$/ };
  }

  const tag = above(node, "JSXOpenTag", "JSXSelfClosingTag");
  const props = tag && kit.components[text(tag.getChild("JSXIdentifier") ?? { from: 0, to: 0 })]?.props;
  if (!tag || !props) return null;
  const attribute = above(node, "JSXAttribute");
  if (attribute && attribute.from >= tag.from && node.name === "JSXAttributeValue") {
    const values = props.find((p) => p.name === text(attribute.firstChild!))?.values;
    return values ? { from: word.from, options: values.map((value) => ({ label: value })), validFor: /^[\w-]*$/ } : null;
  }
  if (above(node, "JSXEscape", "JSXAttributeValue") || !/\s$/.test(before) || (word.from === word.to && !context.explicit)) return null;
  const used = tag.getChildren("JSXAttribute").filter((a) => a.from !== word.from).map((a) => text(a.firstChild!));
  return { from: word.from, options: props.filter(({ name, type }) => type !== "false" && !used.includes(name)).map(prop), validFor: /^[\w-]*$/ };
}
