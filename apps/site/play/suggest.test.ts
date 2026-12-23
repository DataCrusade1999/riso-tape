import { CompletionContext } from "@codemirror/autocomplete";
import { javascript } from "@codemirror/lang-javascript";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { readKit } from "./kit.mjs";
import { importOf, suggest } from "./suggest";

const kit = readKit();
/** What is suggested at the | in the code. */
function at(code: string, explicit = false) {
  const pos = code.indexOf("|");
  const state = EditorState.create({ doc: code.slice(0, pos) + code.slice(pos + 1), extensions: [javascript({ jsx: true, typescript: true })] });
  const result = suggest(new CompletionContext(state, pos, explicit), kit);
  return result && { typed: state.sliceDoc(result.from, pos), labels: result.options.map((o) => o.label), options: result.options };
}

describe("the package's facts", () => {
  it("has the variables, the components and their props", () => {
    expect(kit.variables["--rt-ink-pink"]).toEqual(["#ff48b0"]);
    expect(kit.components.Button!.props.find((p) => p.name === "variant")?.values).toEqual(["primary", "secondary", "deep", "ghost", "danger", "quiet-danger"]);
    expect(kit.names).toContain("useToast");
    // Through Omit, extends, a union and a memo component.
    expect(kit.components.LiveStatusBadge!.props.map((p) => p.name)).toEqual(expect.arrayContaining(["status", "announce"]));
    expect(kit.components.Button!.props.map((p) => p.name)).toEqual(expect.arrayContaining(["asChild", "loading"]));
    expect(kit.components.CommandBarButton!.props.map((p) => p.name)).toEqual(expect.arrayContaining(["hint", "loading"]));
  });

  it("explains without pointing at the repo's own documents", () => {
    expect(JSON.stringify(kit.components)).not.toMatch(/\((DESIGN\.md|plan|issue|board)/);
  });
});

describe("suggest", () => {
  it("gives variables, and wraps one that is not in var() yet", () => {
    const inside = at('const s = { color: "var(--rt-color-te|" };')!;
    expect(inside.typed).toBe("--rt-color-te");
    expect(inside.options.find((o) => o.label === "--rt-color-text-primary")).toMatchObject({ apply: "--rt-color-text-primary)", type: "colour" });
    expect(at('const s = { color: "--rt-|" };')!.options[0]!.apply).toMatch(/^var\(--rt-[\w-]+\)$/);
    expect(at('const s = { color: "var(--rt-|)" };')!.options[0]!.apply).toMatch(/^--rt-[\w-]+$/);
    for (const code of ['const s = "--rt-|', "const s = `1px solid ${a} --|`;", '<p className="--rt-|" />;', "// --rt-|", "/* --rt-| */"]) expect(at(code), code).not.toBeNull();
    for (const code of ["i--|", "i--|;", "const a = b--|;", "--i|;", "const s = `${i--|}`;", "const a = <p>{i--|}</p>;"]) expect(at(code), code).toBeNull();
  });

  it("gives components after <, and not in a type or a comparison", () => {
    expect(at("export default () => <Pa|")!.labels).toContain("Panel");
    expect(at("export default () => <p><|</p>")!.labels).toContain("Button");
    expect(at("const [a] = useState<Pa|")).toBeNull();
    expect(at("const a = b < Pa|")).toBeNull();
  });

  it("gives a component's own props, less the ones it has", () => {
    const { labels, typed } = at('const a = <Button variant="deep" lo|>Go</Button>;')!;
    expect(typed).toBe("lo");
    expect(labels).toContain("loadingLabel");
    expect(labels).not.toContain("variant");
    expect(at("const a = <Button |>Go</Button>;")).toBeNull();
    expect(at("const a = <Button |>Go</Button>;", true)!.labels).toContain("variant");
    expect(at("const a = <div cl|></div>;")).toBeNull();
    // It can only be false there, so there is nothing to add.
    expect(at("const a = <CommandBarButton |></CommandBarButton>;", true)!.labels).not.toContain("asChild");
    expect(at("const a = <Button |></Button>;", true)!.labels).toContain("asChild");
    expect(at("const a = <Button onClick={() => lo|}>Go</Button>;")).toBeNull();
  });

  it("gives the words a prop takes", () => {
    expect(at('const a = <Button variant="|">Go</Button>;')!.labels).toContain("quiet-danger");
    expect(at('const a = <Button loadingLabel="|">Go</Button>;')).toBeNull();
  });

  it("gives names in the package's import only", () => {
    expect(at('import { Pa| } from "@datacrusade1999/riso-tape/react";')!.labels).toEqual(expect.arrayContaining(["Panel", "useToast"]));
    expect(at('import { us| } from "react";')).toBeNull();
  });
});

describe("importOf", () => {
  const added = (code: string) => {
    const edit = importOf(code, "Panel");
    return edit && code.slice(0, edit.from) + edit.insert + code.slice(edit.from);
  };
  it("adds the name once, where the import is", () => {
    const from = 'from "@datacrusade1999/riso-tape/react";';
    expect(added(`import { Button } ${from}`)).toBe(`import { Button, Panel } ${from}`);
    expect(added(`import {\n  Button,\n} ${from}`)).toBe(`import {\n  Button, Panel\n} ${from}`);
    expect(added(`import {} ${from}`)).toBe(`import { Panel } ${from}`);
    expect(added(`import { Button, Panel } ${from}`)).toBeNull();
    expect(added(`import {\n  Button, // Panel\n} ${from}`)).toBe(`import {\n  Button, Panel // Panel\n} ${from}`);
    expect(added(`// import { Panel } ${from}\nconst a = 1;`)).toBe(`import { Panel } ${from}\n// import { Panel } ${from}\nconst a = 1;`);
    const quiet = `/* import { Panel } ${from}\nimport { Panel } ${from} */\n`;
    expect(added(`${quiet}import { Button } ${from}`)).toBe(`${quiet}import { Button, Panel } ${from}`);
    expect(added("const a = 1;")).toBe(`import { Panel } ${from}\nconst a = 1;`);
  });
});
