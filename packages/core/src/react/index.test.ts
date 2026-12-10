import { expect, test } from "vitest";
import * as react from "./index";

test("the ./react barrel loads in jsdom and exports the components", () => {
  expect(typeof document).toBe("object");
  expect(Object.keys(react).sort()).toEqual(
    ["Button", "GRID_BREAKPOINTS", "Grid", "GridItem", "Link", "Measure", "NAMED_SPANS", "Page", "Section", "TRACK_MIN", "WrapList", "WrapListItem"].sort(),
  );
});
