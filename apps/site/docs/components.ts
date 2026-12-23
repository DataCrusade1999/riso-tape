// One entry per docs page about components (#350). Text marks: `code` and [words](slug).
export interface ComponentDoc {
  slug: string;
  name: string;
  lead: string;
  /** Its page in Storybook: /storybook/?path=/docs/<story>--docs */
  story: string;
  /** The exports this page is about. A test fails when a public component is on no page. */
  covers: string[];
  use: string[];
  instead: string[];
}

export const COMPONENTS: ComponentDoc[] = [
  {
    slug: "layout",
    name: "Layout",
    lead: "The page frame: margins, a twelve-column grid, a readable text width and lists that wrap.",
    story: "layout-compositions",
    covers: ["Page", "Section", "Grid", "GridItem", "Measure", "WrapList", "WrapListItem"],
    use: [
      "The frame of any page: `Page`, then a `Section` for each part.",
      "Columns that change with the screen, with `Grid` and `GridItem`.",
      "Running text, in a `Measure` so lines stay short.",
      "Cards or chips in even tracks, in a `WrapList`.",
    ],
    instead: [
      "A framed box: a [Panel](panel).",
      "Rows of data: a [DataTable](data-table).",
    ],
  },
  {
    slug: "button",
    name: "Button",
    lead: "An action on the page: submit a form, open a confirm, pause a stream.",
    story: "components-button",
    covers: ["Button"],
    use: [
      "The one main action on a screen, as `primary`.",
      "Everything beside it, as the default or `ghost`.",
      "Deleting something, as `danger`, always inside a confirm.",
    ],
    instead: [
      "Going to another page: a [Link](link).",
      "The one step of a launch page: a [CallToAction](call-to-action).",
      "Saying that something failed: a [Toast](toast).",
    ],
  },
  {
    slug: "link",
    name: "Link",
    lead: "Goes somewhere: another page, another site, a place on this page.",
    story: "components-link",
    covers: ["Link"],
    use: [
      "Links in running text, as `inline`.",
      "Links in a menu, as `nav`; mark the current page with `aria-current=\"page\"`.",
      "Links that leave the site, as `external`: they get a mark and the safe `rel`.",
    ],
    instead: [
      "Doing something on this page: a [Button](button).",
      "A whole card that opens a tool: a [ToolCard](tool-card).",
    ],
  },
  {
    slug: "fields",
    name: "Text fields",
    lead: "One line or a few lines of text, with a label, a hint and an error in the right places.",
    story: "components-textfield",
    covers: ["TextField", "TextArea"],
    use: [
      "Names, addresses, numbers: `TextField`.",
      "Longer text that grows as you type: `TextArea`.",
      "Errors in words that say how to fix them, through `error`.",
    ],
    instead: [
      "Picking from a known list: a [Select](select) or a [choice](choices).",
      "Searching for a page or an action: the [CommandBar](command-bar).",
    ],
  },
  {
    slug: "choices",
    name: "Choices",
    lead: "Checkbox, radio group, switch and segmented control: picking from a few things you can see.",
    story: "components-form-controls",
    covers: ["Checkbox", "RadioGroup", "SegmentedControl", "Switch"],
    use: [
      "Several yes or no choices, saved with the form: `Checkbox`.",
      "One of up to six options: `RadioGroup`.",
      "A setting that acts at once: `Switch`.",
      "A different view of the same content: `SegmentedControl`.",
    ],
    instead: [
      "More than about six options: a [Select](select).",
      "Views with their own address: a `SegmentedNav`, on [Navigation](navigation).",
    ],
  },
  {
    slug: "select",
    name: "Select",
    lead: "One value from a list too long to show in full.",
    story: "components-select",
    covers: ["Select"],
    use: [
      "About seven options or more.",
      "Tight spaces, such as a toolbar.",
      "Phones too: they get their own picker.",
    ],
    instead: [
      "Up to six options that can all stay visible: a [radio group](choices).",
      "Several values at once: checkboxes or [filter chips](chip).",
      "A list to search: the [CommandBar](command-bar).",
    ],
  },
  {
    slug: "menu",
    name: "Menu",
    lead: "A button that opens a short list: places to go, one thing to choose, or things to do. Its links work without JavaScript.",
    story: "components-menu",
    covers: ["Menu", "MenuLinks", "MenuChoice", "MenuActions"],
    use: [
      "Links that have no room in the header, with `MenuLinks`. The theme button on this page is one.",
      "A setting such as the order of a list, with `MenuChoice`.",
      "What can be done with one thing, with `MenuActions`. Put a delete in a `MenuActions` of its own, and ask first in a [ConfirmDialog](dialog).",
    ],
    instead: [
      "A field in a form, or a long list: a [Select](select).",
      "Two or three things to do that fit: [buttons](button) in the open.",
      "Text that opens in place: a [Disclosure](disclosure).",
      "Inside a box that scrolls or clips, which would cut the list off: open a [Dialog](dialog).",
    ],
  },
  {
    slug: "dialog",
    name: "Dialog",
    lead: "A short task or a question on top of the page. On a phone it comes up as a sheet.",
    story: "components-dialog",
    covers: ["Dialog", "DialogTrigger", "DialogContent", "DialogClose", "ConfirmDialog"],
    use: [
      "A small form that belongs to the page behind it: `Dialog`.",
      "Anything that can’t be undone: `ConfirmDialog`, with a button that names the action.",
    ],
    instead: [
      "Saying that something worked: a [Toast](toast).",
      "More detail in place: a [Disclosure](disclosure).",
    ],
  },
  {
    slug: "toast",
    name: "Toast",
    lead: "Says what happened, in a corner, without stopping anyone.",
    story: "components-toast",
    covers: ["ToastProvider"],
    use: [
      "Work in progress that ends in Done.",
      "A failure, with Retry.",
      "A deletion that can still be undone, with Undo.",
    ],
    instead: [
      "A question that needs an answer: a [ConfirmDialog](dialog).",
      "An error in one field: the field’s own `error`, on [Text fields](fields).",
      "The whole page being offline: an `OfflineBar`, on [Counters and states](states).",
    ],
  },
  {
    slug: "feedback",
    name: "Progress and tooltips",
    lead: "What to show while something loads, and a short name for a button that has only an icon.",
    story: "components-feedback",
    covers: ["ProgressBar", "Skeleton", "SkeletonRegion", "Tooltip", "TooltipProvider"],
    use: [
      "Work with a known length: `ProgressBar`.",
      "A part of the page that is still loading: `SkeletonRegion`. It says so when it gets slow.",
      "A few extra words on hover or focus: `Tooltip`.",
    ],
    instead: [
      "Work started by a button: the button’s own `loading`, on [Button](button).",
      "Anything people must read: put it on the page, not in a tooltip.",
    ],
  },
  {
    slug: "status",
    name: "StatusBadge",
    lead: "Live, Paused, Down, Stale or Cached. Always a word and a shape, never colour alone.",
    story: "components-statusbadge",
    covers: ["StatusBadge", "LiveStatusBadge", "Heartbeat"],
    use: [
      "The state of a service or a feed: `StatusBadge`.",
      "A state that changes while people watch: `LiveStatusBadge`, which announces it.",
      "When the last report came in: `Heartbeat`.",
    ],
    instead: [
      "A label that never changes: a [Chip](chip).",
      "Which group a number belongs to: a [Legend](legend).",
    ],
  },
  {
    slug: "chip",
    name: "Chip",
    lead: "A small label, or a filter you can switch on and off.",
    story: "components-statusbadge",
    covers: ["Chip", "FilterChip", "FilterChipGroup", "FilterChipGroupItem"],
    use: [
      "A tag or a version beside a name: `Chip`.",
      "Filtering a list by several tags: `FilterChipGroup`.",
    ],
    instead: [
      "Live or Down: a [StatusBadge](status).",
      "One view or another: a [segmented control](choices).",
    ],
  },
  {
    slug: "states",
    name: "Counters and states",
    lead: "Big numbers, and the words for when there is nothing to show.",
    story: "components-counter-and-states",
    covers: ["Counter", "CounterGroup", "EmptyState", "ErrorState", "OfflineBar"],
    use: [
      "A few numbers at the top of a dashboard: `CounterGroup`. A missing number says why.",
      "A list with nothing in it yet: `EmptyState`.",
      "A part of the page that failed, or a missing page: `ErrorState`.",
      "No connection: `OfflineBar`.",
    ],
    instead: [
      "Many numbers to compare: a [DataTable](data-table) or a [chart](charts).",
    ],
  },
  {
    slug: "panel",
    name: "Panel",
    lead: "A framed box with a printed shadow. It keeps related things together.",
    story: "components-panel",
    covers: ["Panel"],
    use: [
      "One subject on a busy page.",
      "Content on a coloured ground: the panel brings its own paper.",
    ],
    instead: [
      "Something to click as a whole: a [ToolCard](tool-card).",
      "Every section of a page: most need only a heading and space.",
    ],
  },
  {
    slug: "disclosure",
    name: "Disclosure",
    lead: "A line that opens to show more. It works without JavaScript.",
    story: "components-disclosure",
    covers: ["Disclosure"],
    use: [
      "Questions and answers.",
      "Details most people skip, such as the code behind a page.",
    ],
    instead: [
      "Anything everyone needs: leave it open on the page.",
      "A task: a [Dialog](dialog).",
    ],
  },
  {
    slug: "steps",
    name: "Steps",
    lead: "A numbered list of things to do in order.",
    story: "components-steps",
    covers: ["Steps"],
    use: [
      "Setup guides and recipes. Each step can hold [code](code-block).",
    ],
    instead: [
      "A list with no order: a plain list.",
      "Progress through work: a [ProgressBar](feedback).",
    ],
  },
  {
    slug: "title",
    name: "Title",
    lead: "A heading in ink that prints a hair out of register.",
    story: "components-title",
    covers: ["Title"],
    use: [
      "The one big heading of a page.",
      "A name plate, in the page’s display face.",
    ],
    instead: [
      "Section headings: plain `h2` and `h3`, which stay quiet.",
      "Anything under 40px: the second ink gets muddy.",
    ],
  },
  {
    slug: "navigation",
    name: "Navigation",
    lead: "The header, the footer, tabs that are links, a bottom bar for phones and a skip link.",
    story: "components-navigation",
    covers: ["SiteHeader", "SegmentedNav", "BottomBar", "Footer", "SkipLink"],
    use: [
      "The top of every page: `SkipLink`, then `SiteHeader`. This page starts with both.",
      "A header that stays while the page scrolls: `sticky`, as on this page.",
      "Two to five views with their own address: `SegmentedNav`.",
      "Up to four main places in a phone app: `BottomBar`.",
    ],
    instead: [
      "Changing a view without a new address: a [segmented control](choices).",
      "Finding one of many pages: the [CommandBar](command-bar).",
    ],
  },
  {
    slug: "command-bar",
    name: "CommandBar",
    lead: "Search for a page or an action from anywhere, with Ctrl K or ⌘ K.",
    story: "components-commandbar",
    covers: ["CommandBar", "CommandBarButton"],
    use: [
      "Sites and tools with more pages than a menu can hold.",
      "A visible way in, with `CommandBarButton`: nobody guesses a shortcut.",
    ],
    instead: [
      "Filtering what is on the page: a [text field](fields) or [filter chips](chip).",
    ],
  },
  {
    slug: "tool-card",
    name: "ToolCard and Tracklist",
    lead: "Lists of things to open: cards with a status, or rows like the back of a cassette.",
    story: "components-toolcard-and-tracklist",
    covers: ["ToolCard", "Tracklist", "TracklistRow"],
    use: [
      "A handful of tools or projects: `ToolCard`.",
      "A longer list that reads in order: `Tracklist`.",
    ],
    instead: [
      "Rows with several facts to compare: a [DataTable](data-table).",
    ],
  },
  {
    slug: "call-to-action",
    name: "CallToAction",
    lead: "The one loud button on a launch page. Made for Bands.",
    story: "components-calltoaction",
    covers: ["CallToAction"],
    use: [
      "The single next step of a launch, a sign-up or a drop. It shows its own progress and result.",
    ],
    instead: [
      "Every other button: a [Button](button).",
      "More than one on a page: then none of them is the main one.",
    ],
  },
  {
    slug: "code-block",
    name: "CodeBlock",
    lead: "Code people copy, with a button that copies it.",
    story: "components-codeblock",
    covers: ["CodeBlock", "CopyButton"],
    use: [
      "Commands and snippets: `CodeBlock`.",
      "One value to copy, such as a hostname: `CopyButton`.",
    ],
    instead: [
      "A word of code in a sentence: a plain `code` element.",
    ],
  },
  {
    slug: "data-table",
    name: "DataTable",
    lead: "Rows and columns people sort, select and compare. On a phone each row becomes a card.",
    story: "components-datatable",
    covers: ["DataTable", "Table", "TableHead", "TableBody", "TableRow", "TableHeaderCell", "TableCell", "TableCaption", "CellBar"],
    use: [
      "Lists with the same facts in every row, with sorting and loading, empty and error states.",
      "Research tables with grouped headings, totals and a `CellBar` in a cell.",
      "A small fixed table, from the `Table` parts.",
    ],
    instead: [
      "One number: a [Counter](states).",
      "A shape that matters more than the values: a [chart](charts).",
    ],
  },
  {
    slug: "charts",
    name: "Charts",
    lead: "Shares, changes, counts, lines and maps. Every chart has its numbers in words and in a table.",
    story: "data-charts",
    covers: ["ShareBar", "CompareBar", "DeltaBar", "UnitGrid", "SmallMultiples", "TimeSeries", "ShapeMap", "RampKey", "SourceLine", "NoData"],
    use: [
      "Parts of a whole: `ShareBar`, or `UnitGrid` for things you can count.",
      "Before and after: `CompareBar`; only the change: `DeltaBar`.",
      "The same split in many places: `SmallMultiples`, or `ShapeMap` on a map.",
      "A line over time: `TimeSeries`.",
      "Where the numbers came from: `SourceLine`.",
    ],
    instead: [
      "Numbers that arrive while you watch: the [LiveChart](live-chart).",
      "Exact values to look up: a [DataTable](data-table).",
    ],
  },
  {
    slug: "legend",
    name: "Legend and swatches",
    lead: "Which ink and pattern stands for which group. Eight inks, the same in every theme.",
    story: "components-data-primitives",
    covers: ["Legend", "Swatch", "PatternDefs"],
    use: [
      "The key to a chart of your own.",
      "A swatch beside a group’s name in a table.",
      "A pattern for a group’s partners, so colour never works alone.",
    ],
    instead: [
      "The package’s own [charts](charts): they bring their key.",
      "Status: a [StatusBadge](status).",
    ],
  },
  {
    slug: "live-chart",
    name: "LiveChart",
    lead: "Bars that arrive as they happen, with pause, a reading by keyboard and a table.",
    story: "components-livechart",
    covers: ["LiveChart"],
    use: [
      "A feed with a steady beat, such as requests every ten seconds.",
      "A second share inside each bar, such as blocked queries.",
    ],
    instead: [
      "History that no longer changes: a `TimeSeries`, on [Charts](charts).",
    ],
  },
  {
    slug: "live-log",
    name: "LiveLog",
    lead: "A list of events that grows at the top, and waits while you read.",
    story: "components-livelog",
    covers: ["LiveLog"],
    use: [
      "Queries, deploys, sign-ins: any stream of small events. Name your own results with `results`.",
    ],
    instead: [
      "Records to sort and compare: a [DataTable](data-table).",
      "One event people must notice: a [Toast](toast).",
    ],
  },
  {
    slug: "cassette",
    name: "Cassette",
    lead: "The riso cassette, as one drawing. Its reels turn.",
    story: "components-cassette",
    covers: ["Cassette"],
    use: [
      "The picture on a front page, or an empty state with `state=\"empty\"`.",
      "A sign that something plays, with `reels=\"live\"`.",
    ],
    instead: [
      "A status by itself: add a [StatusBadge](status). The drawing is hidden from screen readers.",
    ],
  },
];
