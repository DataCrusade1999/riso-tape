// The ./react export. Named exports only, no directive here: each component file carries its own.
// Plan and batch order: docs/plans/react-components.md.

// Button and Link (batch 2), client.
export { Button, type ButtonProps, type ButtonVariant } from "./button/button";
export { Link, type LinkProps } from "./link/link";

// TextField and TextArea (batch 3), client; focusFirstInvalid is server-safe.
export { type FieldCommon, TextField, type TextFieldProps } from "./field/text-field";
export { TextArea, type TextAreaProps } from "./field/text-area";
export { focusFirstInvalid } from "./field/focus-first-invalid";

// Form controls (batch 6, plan 3.5, board B23), client.
export { Checkbox, type CheckboxProps } from "./control/checkbox";
export { type RadioGroupProps, RadioGroup, type RadioOption } from "./control/radio-group";
export { SegmentedControl, type SegmentedControlProps, type SegmentedOption } from "./control/segmented-control";
export { Select, type SelectOption, type SelectProps } from "./control/select";
export { Switch, type SwitchLook, type SwitchProps } from "./control/switch";

// Status, chips and heartbeat (batch 4). StatusBadge, Chip and deriveStatus are server-safe;
// LiveStatusBadge, FilterChip and Heartbeat are client.
export { STATUS_WORDS, type Status, StatusBadge, type StatusBadgeProps } from "./status/status-badge";
export { LiveStatusBadge, type LiveStatusBadgeProps } from "./status/live-status-badge";
export { type DeriveStatusInput, deriveStatus } from "./status/derive-status";
export { Chip, type ChipProps } from "./chip/chip";
export {
  FilterChip,
  FilterChipGroup,
  FilterChipGroupItem,
  type FilterChipGroupItemProps,
  type FilterChipGroupProps,
  type FilterChipProps,
} from "./chip/filter-chip";
export { Heartbeat, type HeartbeatProps, type HeartbeatStatus } from "./heartbeat/heartbeat";

// LiveLog (batch 5), client.
export { type LiveLogProps, LiveLog, type LogEntry, type LogResult, type LogResultLook, type LogResultStyle, type LogRow } from "./live-log/live-log";

// Panel (Bands, board B21), server-safe.
export { Panel, type PanelProps } from "./panel/panel";

// Title, Steps and Disclosure (boards B26 and B27), server-safe.
export { Disclosure, type DisclosureProps } from "./disclosure/disclosure";
export { type StepItem, Steps, type StepsProps } from "./steps/steps";
export { Title, type TitleProps } from "./title/title";

// Navigation (batch 10, plan 3.21): SkipLink, SiteHeader and Footer are server-safe; BottomBar is client.
export { BottomBar, type BottomBarProps } from "./nav/bottom-bar";
export { Footer, type FooterLink, type FooterProps } from "./nav/footer";
export type { NavItem } from "./nav/nav-item";
export { SegmentedNav, type SegmentedNavProps } from "./nav/segmented-nav";
export { SiteHeader, type SiteHeaderProps } from "./nav/site-header";
export { SkipLink, type SkipLinkProps } from "./nav/skip-link";
// Dialog and ConfirmDialog (batch 8, plan 3.12), client components on Radix.
export { ConfirmDialog, type ConfirmDialogProps } from "./dialog/confirm-dialog";
export { Dialog, DialogClose, DialogContent, type DialogContentProps, DialogTrigger } from "./dialog/dialog";
export { type ToastApi, type ToastKind, type ToastOptions, ToastProvider, type ToastProviderProps, type ToastUndo, useToast } from "./toast/toast";
// Feedback primitives (batch 7, plan 3.18 and 3.19): Skeleton is server-safe, the rest are client components.
export { ProgressBar, type ProgressBarProps } from "./feedback/progress-bar";
export { Skeleton, type SkeletonProps } from "./feedback/skeleton-block";
export { SkeletonRegion, type SkeletonRegionProps } from "./feedback/skeleton";
export { Tooltip, type TooltipProps, TooltipProvider } from "./feedback/tooltip";
// Counter and the empty, error and offline states (batch 7, plan 3.17 and 3.20). ErrorState is client; the rest are server-safe.
export { Counter, CounterGroup, type CounterProps } from "./counter/counter";
export { EmptyState, type EmptyStateProps } from "./states/empty-state";
export { ErrorState, type ErrorStateProps } from "./states/error-state";
export { OfflineBar, type OfflineBarProps } from "./states/offline-bar";

// ToolCard and Tracklist (batch 11, plan 3.9 and 3.10), server-safe.
export { ToolCard, type ToolCardProps } from "./tool-card/tool-card";
export { Tracklist, type TracklistProps, TracklistRow, type TracklistRowProps } from "./tracklist/tracklist";

// Menu (issue #424, board B35), client.
export {
  Menu,
  type MenuAction,
  MenuActions,
  type MenuActionsProps,
  MenuChoice,
  type MenuChoiceProps,
  type MenuLinkItem,
  MenuLinks,
  type MenuLinksProps,
  type MenuOption,
  type MenuProps,
} from "./menu/menu";

// The 2D SVG cassette (batch 11, plan 3.22), server-safe.
export { Cassette, type CassetteProps } from "./cassette/cassette";
// CallToAction (Bands, boards B18 and B19), client.
export { CallToAction, type CallToActionLook, type CallToActionProps, type CallToActionState } from "./cta/call-to-action";

// CommandBar (batch 8, plan 3.13), client components on Radix Dialog and cmdk.
export { CommandBar, CommandBarButton, type CommandBarButtonProps, type CommandBarProps, type CommandItem } from "./command/command-bar";
export { useCommandHotkey } from "./command/use-command-hotkey";

// Table primitives (server-safe) and DataTable (client), batch 9, plan 3.14.
export { CellBar, type CellBarProps } from "./table/cell-bar";
export { type Column, DataTable, type DataTableProps, type TableSort } from "./table/data-table";
export { Table, TableBody, TableCaption, TableCell, TableHead, TableHeaderCell, TableRow } from "./table/table";

// LiveChart (batch 9, plan 3.15), client; deriveChartStatus is pure.
export { deriveChartStatus } from "./chart/derive-chart-status";
export { type ChartPoint, LiveChart, type LiveChartProps } from "./chart/live-chart";

// Data primitives (Gazette, DESIGN.md 14.3, board G6); the inks work in every theme. Legend,
// PatternDefs and screenFill are server-safe; Swatch is client (useId).
export { Legend, type LegendItem, type LegendProps } from "./data/legend";
export { PatternDefs, type PatternDefsProps } from "./data/pattern-defs";
export { type DataInk, type DataScreen, type DataSlot, screenFill } from "./data/screens";
export { Swatch, type SwatchProps } from "./data/swatch";

// Data charts (DESIGN.md 14.8, boards G6 and G8): client components, each with its table and states.
// RampKey, SourceLine and NoData are server-safe.
export type { DataChartProps, DataMarker, DataSegment } from "./data/chart-figure";
export { CompareBar, type CompareBarProps, type CompareBarRow } from "./data/compare-bar";
export { DeltaBar, type DeltaBarProps, type DeltaBarRow } from "./data/delta-bar";
export { NoData } from "./data/no-data";
export { RampKey, type RampKeyProps, type RampSteps } from "./data/ramp-key";
export { type MapShape, ShapeMap, type ShapeMapProps } from "./data/shape-map";
export { ShareBar, type ShareBarProps, type ShareBarSegment } from "./data/share-bar";
export { SmallMultiples, type SmallMultiplesProps, type SmallMultiplesRow } from "./data/small-multiples";
export { SourceLine, type SourceLineProps } from "./data/source-line";
export { TimeSeries, type TimeSeriesLine, type TimeSeriesPoint, type TimeSeriesProps } from "./data/time-series";
export { UnitGrid, type UnitGridProps } from "./data/unit-grid";

// Layout primitives (batch 1), server-safe.
export { Grid, GridItem, type GridItemProps, type GridProps } from "./layout/grid";
export { Measure, type MeasureProps } from "./layout/measure";
export { Page, type PageProps } from "./layout/page";
export { Section, type SectionProps } from "./layout/section";
export {
  GRID_BREAKPOINTS,
  type GridBreakpoint,
  NAMED_SPANS,
  type NamedSpan,
  type Span,
  TRACK_MIN,
  type TrackMin,
} from "./layout/spans";
export { WrapList, WrapListItem, type WrapListItemProps, type WrapListProps } from "./layout/wrap-list";

// CodeBlock and CopyButton (issue #306, boards W3), client.
export { CodeBlock, type CodeBlockProps } from "./code/code-block";
export { CopyButton, type CopyButtonProps } from "./code/copy-button";
