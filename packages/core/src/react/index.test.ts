import { expect, test } from "vitest";
import * as react from "./index";

test("the ./react barrel loads in jsdom and exports the components", () => {
  expect(typeof document).toBe("object");
  expect(Object.keys(react).sort()).toEqual(
    ["BottomBar", "Button", "CallToAction", "Cassette", "Checkbox", "Chip", "CommandBar", "CommandBarButton", "ConfirmDialog", "Counter", "CounterGroup", "DataTable", "Dialog", "DialogClose", "DialogContent", "DialogTrigger", "EmptyState", "ErrorState", "FilterChip", "FilterChipGroup", "FilterChipGroupItem", "Footer", "GRID_BREAKPOINTS", "Grid", "GridItem", "Heartbeat", "Link", "LiveChart", "LiveLog", "LiveStatusBadge", "Measure", "NAMED_SPANS", "OfflineBar", "Page", "Panel", "ProgressBar", "RadioGroup", "STATUS_WORDS", "Section", "Select", "SiteHeader", "Skeleton", "SkeletonRegion", "SkipLink", "StatusBadge", "Switch", "TRACK_MIN", "Table", "TableBody", "TableCaption", "TableCell", "TableHead", "TableHeaderCell", "TableRow", "TextArea", "TextField", "ToastProvider", "ToolCard", "Tooltip", "TooltipProvider", "Tracklist", "TracklistRow", "WrapList", "WrapListItem", "deriveChartStatus", "deriveStatus", "focusFirstInvalid", "useCommandHotkey", "useToast"].sort(),
  );
});
