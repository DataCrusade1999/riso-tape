import { parse, type Node } from "acorn";
import { simple } from "acorn-walk";
import { transform } from "sucrase";

/** What the sandbox's import map holds (sandbox/build.mjs). */
export const MODULES = ["react", "react/jsx-runtime", "react-dom", "react-dom/client", "@datacrusade1999/riso-tape/react", "@datacrusade1999/riso-tape/three", "@datacrusade1999/riso-tape/three/support", "three"];

export class CodeError extends Error {
  constructor(
    message: string,
    readonly line?: number,
  ) {
    super(message);
  }
}

/** Runs a parser, and turns its "message (line:column)" into a message and a line. */
function parsed<T>(work: () => T): T {
  try {
    return work();
  } catch (error) {
    const [, message, line] = /^(?:Error transforming \S+: )?([\s\S]*?)\s*\((\d+):\d+\)$/.exec((error as Error).message) ?? [];
    throw new CodeError(message ?? (error as Error).message, line ? Number(line) : undefined);
  }
}

const LOOPS = ["ForStatement", "WhileStatement", "DoWhileStatement", "ForInStatement", "ForOfStatement"];

/**
 * TypeScript and JSX to a module the sandbox can import. Lines stay where they were. Each turn of a
 * loop calls the sandbox's `__loop()`, which stops one that never ends (sandbox/run.ts).
 */
export function compile(source: string): string {
  const { code } = parsed(() => transform(source, { transforms: ["typescript", "jsx"], jsxRuntime: "automatic", production: true }));
  const tree = parsed(() => parse(code, { ecmaVersion: "latest", sourceType: "module", locations: true }));

  const allow = (from: unknown, node: Node) => {
    if (typeof from === "string" && !MODULES.includes(from)) throw new CodeError(`The editor has no "${from}". It has react, react-dom, three and @datacrusade1999/riso-tape.`, node.loc?.start.line);
  };
  let hasDefault = false;
  for (const node of tree.body) {
    if (node.type === "ExportDefaultDeclaration") hasDefault = true;
    if (node.type === "ExportNamedDeclaration" && node.specifiers.some((s) => s.exported.type === "Identifier" && s.exported.name === "default")) hasDefault = true;
    if ("source" in node && node.source) allow(node.source.value, node);
  }
  if (!hasDefault) throw new CodeError("Export your component as the default: export default function Example() { … }");

  // Text to add, by place. Loops come inner first, so an outer one opens before what is there and closes after it.
  const added = new Map<number, string>();
  const loop = (node: Node) => {
    const { body } = node as Node & { body: Node };
    added.set(body.start, `{ __loop(); ${added.get(body.start) ?? ""}`);
    added.set(body.end, `${added.get(body.end) ?? ""} }`);
  };
  const load = (node: Node) => {
    const { source: from } = node as Node & { source: Node & { value?: unknown } };
    allow(from.value, node);
  };
  simple(tree, { ...Object.fromEntries(LOOPS.map((type) => [type, loop])), ImportExpression: load });
  return [...added].sort(([a], [b]) => b - a).reduce((text, [at, more]) => text.slice(0, at) + more + text.slice(at), code);
}
