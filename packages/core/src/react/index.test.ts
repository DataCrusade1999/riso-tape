import { expect, test } from "vitest";
import * as react from "./index";

test("the ./react barrel loads in jsdom and exports the components", () => {
  expect(typeof document).toBe("object");
  expect(Object.keys(react).sort()).toEqual(
    ["BottomBar", "Button", "CallToAction", "Cassette", "CellBar", "Checkbox", "Chip", "CodeBlock", "CommandBar", "CommandBarButton", "ConfirmDialog", "CopyButton", "Counter", "CounterGroup", "DataTable", "CompareBar", "DeltaBar", "NoData", "RampKey", "ShapeMap", "ShareBar", "SmallMultiples", "SourceLine", "TimeSeries", "UnitGrid", "Dialog", "DialogClose", "DialogContent", "DialogTrigger", "Disclosure", "Steps", "Title", "EmptyState", "ErrorState", "FilterChip", "FilterChipGroup", "FilterChipGroupItem", "Footer", "GRID_BREAKPOINTS", "Grid", "GridItem", "Heartbeat", "Link", "LiveChart", "LiveLog", "Legend", "LiveStatusBadge", "Measure", "Menu", "MenuActions", "MenuChoice", "MenuLinks", "NAMED_SPANS", "OfflineBar", "Page", "Panel", "PatternDefs", "ProgressBar", "RadioGroup", "STATUS_WORDS", "Section", "SegmentedControl", "SegmentedNav", "Select", "SiteHeader", "Skeleton", "SkeletonRegion", "SkipLink", "StatusBadge", "Swatch", "Switch", "TRACK_MIN", "Table", "TableBody", "TableCaption", "TableCell", "TableHead", "TableHeaderCell", "TableRow", "TextArea", "TextField", "ToastProvider", "ToolCard", "Tooltip", "TooltipProvider", "Tracklist", "TracklistRow", "WrapList", "WrapListItem", "deriveChartStatus", "deriveStatus", "focusFirstInvalid", "screenFill", "useCommandHotkey", "useToast"].sort(),
  );
});
