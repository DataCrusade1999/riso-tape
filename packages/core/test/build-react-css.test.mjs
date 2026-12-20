// The component stylesheet build (scripts/build-react-css.mjs): what it strips, and what it keeps.
import { describe, expect, test } from "vitest";
import { compactCss } from "../scripts/build-react-css.mjs";

describe("compactCss", () => {
  test("strips comments, indentation, blank lines and carriage returns", () => {
    const src = "/* Button. */\r\n@layer x {\r\n  .a {\r\n    color: red; /* why */\r\n  }\r\n\r\n\r\n  .b {\r\n\tmargin: 0;\r\n  }\r\n}\r\n";
    expect(compactCss(src).trim()).toBe("@layer x {\n.a {\ncolor: red; \n}\n.b {\nmargin: 0;\n}\n}");
  });

  test("keeps one declaration per line and the values untouched", () => {
    const src = "  .a {\n    box-shadow: 4px 4px 0 0 var(--x), 8px 8px 0 0 var(--y);\n    content: \"  two spaces\";\n  }\n";
    expect(compactCss(src)).toBe('.a {\nbox-shadow: 4px 4px 0 0 var(--x), 8px 8px 0 0 var(--y);\ncontent: "  two spaces";\n}\n');
  });
});
