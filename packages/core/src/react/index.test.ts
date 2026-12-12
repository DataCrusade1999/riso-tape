import { expect, test } from "vitest";
import * as react from "./index";

test("the ./react barrel loads in jsdom and exports the components", () => {
  expect(typeof document).toBe("object");
  expect(Object.keys(react).sort()).toEqual(
    ["BottomBar", "Button", "Chip", "ConfirmDialog", "Dialog", "DialogClose", "DialogContent", "DialogTrigger", "FilterChip", "FilterChipGroup", "FilterChipGroupItem", "Footer", "GRID_BREAKPOINTS", "Grid", "GridItem", "Heartbeat", "Link", "LiveLog", "LiveStatusBadge", "Measure", "NAMED_SPANS", "Page", "Panel", "ProgressBar", "STATUS_WORDS", "Section", "SiteHeader", "Skeleton", "SkeletonRegion", "SkipLink", "StatusBadge", "TRACK_MIN", "TextArea", "TextField", "Tooltip", "TooltipProvider", "WrapList", "WrapListItem", "deriveStatus", "focusFirstInvalid"].sort(),
  );
});
