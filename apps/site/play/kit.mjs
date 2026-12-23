// What the editor suggests: the package's own variables, components and props, read from the files it
// ships, so a suggestion can't go out of date. sandbox/build.mjs writes it to /sandbox/kit.json.
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { parser } from "@lezer/javascript";

const PKG = "@datacrusade1999/riso-tape";
const typescript = parser.configure({ dialect: "ts" });

/**
 * @typedef {{ name: string, type: string, doc: string, values?: string[] }} Prop values: the words it takes
 * @typedef {{ doc: string, props: Prop[] }} KitComponent
 * @typedef {{ variables: Record<string, string[]>, components: Record<string, KitComponent>, names: string[] }} Kit
 *   variables: each value a variable takes, over the themes. names: everything ./react exports.
 */

/** @typedef {{ node: import("@lezer/common").SyntaxNode, text: (node: { from: number, to: number }) => string }} Found */

const children = (node) => {
  const all = [];
  for (let child = node.firstChild; child; child = child.nextSibling) all.push(child);
  return all;
};

/** The comment above a declaration or a prop: its first sentence. */
function docOf({ node, text }) {
  const before = node.prevSibling;
  if (before?.name !== "BlockComment") return "";
  const words = text(before).replace(/^\/\*\*|\*\/$/g, "").replace(/^\s*\* ?/gm, "").replace(/\s+/g, " ").replace(/ \((?:DESIGN\.md|plan|issue|boards?) [^)]*\)/g, "").trim();
  return /^.*?[.?!](?= [A-Z"]|$)/.exec(words)?.[0] ?? words;
}

function declarations(dir) {
  const [types, values] = [new Map(), new Map()];
  const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".d.ts"));
  for (const file of files) {
    const source = readFileSync(join(dir, file), "utf8");
    const text = ({ from, to }) => source.slice(from, to);
    for (const top of children(typescript.parse(source).topNode)) {
      // `export declare function X`, with its comment before `export`.
      let node = top;
      while (["ExportDeclaration", "AmbientDeclaration"].includes(node.name)) {
        const inner = children(node).find((n) => /Declaration$|^AmbientFunction/.test(n.name));
        if (!inner) break;
        node = inner;
      }
      const name = node.getChild("TypeDefinition") ?? node.getChild("VariableDefinition");
      if (name) (node.name.includes("Type") || node.name.includes("Interface") ? types : values).set(text(name), { node, text, doc: docOf({ node: top, text }) });
    }
  }
  return { types, values };
}

/** @returns {Kit} */
export function readKit(from = import.meta.url) {
  const root = dirname(createRequire(from).resolve(`${PKG}/package.json`));
  const { types, values } = declarations(join(root, "dist/react"));

  /** The words a type allows: "a" | "b", also behind a name. */
  function words({ node, text }) {
    if (node.name === "TypeName") {
      const alias = types.get(text(node));
      return alias?.node.name === "TypeAliasDeclaration" ? words({ node: alias.node.lastChild.name === ";" ? alias.node.lastChild.prevSibling : alias.node.lastChild, text: alias.text }) : [];
    }
    if (node.name === "LiteralType") return node.firstChild.name === "String" ? [JSON.parse(text(node))] : [];
    if (["UnionType", "ParenthesizedType"].includes(node.name)) return children(node).flatMap((n) => words({ node: n, text }));
    return [];
  }

  /** The props a type holds, through extends, &, |, Omit and Extract. A type from React or Radix is left out. */
  function propsOf({ node, text }, found = new Map()) {
    if (node.name === "TypeName") {
      const type = types.get(text(node));
      if (type) propsOf(type, found);
    } else if (node.name === "ParameterizedType") {
      const [name, args] = [node.getChild("TypeName"), node.getChild("TypeArgList")];
      if (name && text(name) === "Omit") {
        const [of, without] = children(args).filter((n) => !/^[<>,]$/.test(n.name));
        const less = propsOf({ node: of, text });
        for (const key of words({ node: without, text })) less.delete(key);
        for (const [key, prop] of less) if (!found.has(key)) found.set(key, prop);
      } else if (name && text(name) === "Extract") {
        // The half of a union where a prop has one type: `Extract<ButtonProps, { asChild?: false }>`.
        const [of, where] = children(args).filter((n) => !/^[<>,]$/.test(n.name));
        const picked = propsOf({ node: of, text });
        for (const [key, { type }] of propsOf({ node: where, text })) if (picked.has(key)) picked.set(key, { ...picked.get(key), type });
        for (const [key, prop] of picked) if (!found.has(key)) found.set(key, prop);
      } else if (name) propsOf({ node: name, text }, found);
    } else if (node.name === "ObjectType") {
      for (const prop of node.getChildren("PropertyType")) {
        const name = text(prop.getChild("PropertyDefinition") ?? prop.firstChild);
        const type = prop.getChild("TypeAnnotation")?.lastChild;
        // `loading?: never` in one half of a union says only that the other half has it.
        if (!type || text(type) === "never") continue;
        const known = found.get(name);
        // `asChild: true` in one half and `asChild?: false` in the other.
        if (known && `${known.type} ${text(type)}`.match(/^(true false|false true)$/)) known.type = "boolean";
        if (known) continue;
        const allowed = words({ node: type, text });
        found.set(name, { name, type: text(type).replace(/\s+/g, " "), doc: docOf({ node: prop, text }), ...(allowed.length > 0 && { values: allowed }) });
      }
    } else if (node.name !== "TypeParamList") {
      for (const child of children(node)) propsOf({ node: child, text }, found);
    }
    return found;
  }

  const index = readFileSync(join(root, "dist/react/index.d.ts"), "utf8");
  const names = [...index.matchAll(/^export \{([^}]*)\}/gm)].flatMap(([, list]) => list.split(",").map((n) => n.trim())).filter((n) => n && !n.startsWith("type "));
  const components = {};
  for (const name of names) {
    const value = values.get(name);
    if (!value || !/^[A-Z][a-z]/.test(name)) continue;
    const params = value.node.getChild("ParamList")?.getChild("TypeAnnotation")?.lastChild;
    // A memo component: `const ChartBar: NamedExoticComponent<ChartBarProps>`.
    const props = params ?? value.node.getChild("TypeAnnotation")?.getChild("ParameterizedType")?.getChild("TypeArgList");
    components[name] = { doc: value.doc, props: props ? [...propsOf({ node: props, text: value.text }).values()] : [] };
  }

  const variables = {};
  const css = ["tokens", "grounds"].map((file) => readFileSync(join(root, `dist/css/${file}.css`), "utf8")).join("\n");
  for (const [, name, value] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--rt-[\w-]+)\s*:\s*([^;}]+)/g)) {
    const known = (variables[name] ??= []);
    if (!known.includes(value.trim())) known.push(value.trim());
  }
  return { variables, components, names: names.sort() };
}
