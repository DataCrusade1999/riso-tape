import { expect, test } from "vitest";
import * as react from "./index";

test("the ./react barrel loads in jsdom and exports nothing yet", () => {
  expect(typeof document).toBe("object");
  expect(Object.keys(react)).toEqual([]);
});
