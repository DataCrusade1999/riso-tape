// CodeBlock's inked plate (issue #306): the well's focus ring must not be the role colour, which is navy on the navy plate.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync(new URL("../src/react/code/code.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("the alt plate gives the code well a visible focus outline colour", () => {
  expect(css).toMatch(/\.rt-code\[data-variant="alt"\] \.rt-code__well:focus-visible[^{]*\{[^}]*outline-color:\s*var\(--_plate-fg\)/);
});
