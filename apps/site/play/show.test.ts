import { expect, it } from "vitest";
import { show } from "./show";

const loop: Record<string, unknown> = { a: 1 };
loop.self = loop;
const twice = { n: 1 };

it.each<[unknown, string]>([
  ["text", "text"],
  [3, "3"],
  [undefined, "undefined"],
  [null, "null"],
  [{ a: [1, "b"], c: undefined }, '{"a":[1,"b"],"c":"undefined"}'],
  [new Map([["a", 1]]), '[["a",1]]'],
  [new RangeError("too far"), "RangeError: too far"],
  [function go() {}, "function go"],
  [loop, '{"a":1,"self":"(itself)"}'],
  [[twice, twice], '[{"n":1},{"n":1}]'],
  [10n, "10"],
])("shows %o", (value, text) => {
  expect(show(value)).toBe(text);
});

it("cuts what is too long", () => {
  expect(show("a".repeat(5000))).toHaveLength(2001);
});
