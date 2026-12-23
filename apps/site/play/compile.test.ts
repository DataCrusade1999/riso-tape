import { describe, expect, it, vi } from "vitest";
import { compile } from "./compile";

/** Runs compiled code the way the sandbox does, with a counter in place of its clock. */
function run(source: string, loop = () => {}) {
  const body = compile(source).replace("export default", "return");
  // oxlint-disable-next-line typescript/no-implied-eval -- running the compiled code is the test
  return new Function("__loop", body)(loop);
}
const failure = (source: string) => {
  try {
    compile(source);
  } catch (error) {
    return error as { message: string; line?: number };
  }
  throw new Error("it compiled");
};

describe("compile", () => {
  it("turns TypeScript and JSX into a module that keeps its imports", () => {
    const code = compile('import { useState } from "react";\nexport default function Example() {\n  const [n] = useState<number>(0);\n  return <p>{n}</p>;\n}\n');
    expect(code).toContain('from "react/jsx-runtime"');
    expect(code).not.toContain("<number>");
    expect(code).not.toContain("<p>");
    expect(code).toMatch(/import \{\s*useState\s*\} from ["']react["']/);
  });

  it("keeps every line where it was, so an error's line is the reader's line", () => {
    const code = compile("type A = {\n  a: string;\n};\nfor (let i = 0; i < 1; i++) {\n  i;\n}\nexport default () => <p>\n  line eight\n</p>;\nconst marker = 1;\n");
    expect(code.split("\n").findIndex((l) => l.includes("marker"))).toBe(9);
  });

  it.each([
    ["for", "let s = 0; for (let i = 0; i < 3; i++) s += i; export default s;", 3, 3],
    ["for of and for in", "let s = 0; for (const x of [1, 2]) { s += x; } for (const k in { a: 1 }) s += k.length; export default s;", 4, 3],
    ["while and do", "let s = 0; while (s < 2) s++; do s++; while (s < 5); export default s;", 5, 5],
    ["loops inside loops, without braces", "let s = 0; for (let i = 0; i < 2; i++) for (const x of [1, 2]) s += x; export default s;", 6, 6],
    ["labels", "let s = 0; a: for (let i = 0; i < 3; i++) for (const x of [1, 2]) { if (x === 2) continue a; s += x; } export default s;", 3, 9],
  ])("checks the clock on each turn of %s, and changes no result", (_, source, result, turns) => {
    const loop = vi.fn();
    expect(run(source, loop)).toBe(result);
    expect(loop).toHaveBeenCalledTimes(turns);
  });

  it("checks loops that await too", () => {
    expect(compile("export default async () => { while (true) await null; }")).toContain("__loop()");
  });

  it("names the line of a mistake", () => {
    expect(failure("const a = 1;\nexport default () => <div>;\n")).toMatchObject({ line: expect.any(Number) });
    const { message, line } = failure("const a = 1;\nconst b = = 2;\nexport default a;");
    expect(line).toBe(2);
    expect(message).not.toMatch(/\(\d+:\d+\)/);
  });

  it("says which package it does not have", () => {
    expect(failure('const a = await import("lodash");\nexport default a;')).toMatchObject({ line: 1 });
    expect(() => compile('const a = await import("three");\nexport default a;')).not.toThrow();
    expect(failure('import { chunk } from "lodash";\nexport default () => <p>{chunk.name}</p>;')).toMatchObject({
      message: 'The editor has no "lodash". It has react, react-dom, three and @datacrusade1999/riso-tape.',
      line: 1,
    });
  });

  it("asks for a default export", () => {
    expect(failure("export function Example() { return null; }").message).toBe("Export your component as the default: export default function Example() { … }");
  });
});
