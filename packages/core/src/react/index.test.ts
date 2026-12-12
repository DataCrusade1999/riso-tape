import { expect, test } from "vitest";
import * as react from "./index";

test("the ./react barrel loads in jsdom and exports the components", () => {
  expect(typeof document).toBe("object");
  expect(Object.keys(react).sort()).toEqual(
    ["Button", "Chip", "FilterChip", "FilterChipGroup", "FilterChipGroupItem", "GRID_BREAKPOINTS", "Grid", "GridItem", "Heartbeat", "Link", "LiveLog", "LiveStatusBadge", "Measure", "NAMED_SPANS", "Page", "Panel", "STATUS_WORDS", "Section", "StatusBadge", "TRACK_MIN", "TextArea", "TextField", "WrapList", "WrapListItem", "deriveStatus", "focusFirstInvalid"].sort(),
  );
});
