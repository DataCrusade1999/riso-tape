// Each example beside its own text, so the code a page shows is the code it runs.
import type { ComponentType } from "react";
import Layout from "./layout";
import LayoutSource from "./layout.tsx?raw";
import Button from "./button";
import ButtonSource from "./button.tsx?raw";
import Link from "./link";
import LinkSource from "./link.tsx?raw";
import Fields from "./fields";
import FieldsSource from "./fields.tsx?raw";
import Choices from "./choices";
import ChoicesSource from "./choices.tsx?raw";
import Select from "./select";
import SelectSource from "./select.tsx?raw";
import Menu from "./menu";
import MenuSource from "./menu.tsx?raw";
import Dialog from "./dialog";
import DialogSource from "./dialog.tsx?raw";
import Toast from "./toast";
import ToastSource from "./toast.tsx?raw";
import Feedback from "./feedback";
import FeedbackSource from "./feedback.tsx?raw";
import Status from "./status";
import StatusSource from "./status.tsx?raw";
import Chip from "./chip";
import ChipSource from "./chip.tsx?raw";
import States from "./states";
import StatesSource from "./states.tsx?raw";
import Panel from "./panel";
import PanelSource from "./panel.tsx?raw";
import Disclosure from "./disclosure";
import DisclosureSource from "./disclosure.tsx?raw";
import Steps from "./steps";
import StepsSource from "./steps.tsx?raw";
import Title from "./title";
import TitleSource from "./title.tsx?raw";
import Navigation from "./navigation";
import NavigationSource from "./navigation.tsx?raw";
import CommandBar from "./command-bar";
import CommandBarSource from "./command-bar.tsx?raw";
import ToolCard from "./tool-card";
import ToolCardSource from "./tool-card.tsx?raw";
import CallToAction from "./call-to-action";
import CallToActionSource from "./call-to-action.tsx?raw";
import CodeBlock from "./code-block";
import CodeBlockSource from "./code-block.tsx?raw";
import DataTable from "./data-table";
import DataTableSource from "./data-table.tsx?raw";
import Charts from "./charts";
import ChartsSource from "./charts.tsx?raw";
import Legend from "./legend";
import LegendSource from "./legend.tsx?raw";
import LiveChart from "./live-chart";
import LiveChartSource from "./live-chart.tsx?raw";
import LiveLog from "./live-log";
import LiveLogSource from "./live-log.tsx?raw";
import Cassette from "./cassette";
import CassetteSource from "./cassette.tsx?raw";

export const EXAMPLES: Record<string, { Example: ComponentType; source: string }> = {
  layout: { Example: Layout, source: LayoutSource },
  button: { Example: Button, source: ButtonSource },
  link: { Example: Link, source: LinkSource },
  fields: { Example: Fields, source: FieldsSource },
  choices: { Example: Choices, source: ChoicesSource },
  select: { Example: Select, source: SelectSource },
  menu: { Example: Menu, source: MenuSource },
  dialog: { Example: Dialog, source: DialogSource },
  toast: { Example: Toast, source: ToastSource },
  feedback: { Example: Feedback, source: FeedbackSource },
  status: { Example: Status, source: StatusSource },
  chip: { Example: Chip, source: ChipSource },
  states: { Example: States, source: StatesSource },
  panel: { Example: Panel, source: PanelSource },
  disclosure: { Example: Disclosure, source: DisclosureSource },
  steps: { Example: Steps, source: StepsSource },
  title: { Example: Title, source: TitleSource },
  navigation: { Example: Navigation, source: NavigationSource },
  "command-bar": { Example: CommandBar, source: CommandBarSource },
  "tool-card": { Example: ToolCard, source: ToolCardSource },
  "call-to-action": { Example: CallToAction, source: CallToActionSource },
  "code-block": { Example: CodeBlock, source: CodeBlockSource },
  "data-table": { Example: DataTable, source: DataTableSource },
  charts: { Example: Charts, source: ChartsSource },
  legend: { Example: Legend, source: LegendSource },
  "live-chart": { Example: LiveChart, source: LiveChartSource },
  "live-log": { Example: LiveLog, source: LiveLogSource },
  cassette: { Example: Cassette, source: CassetteSource },
};
