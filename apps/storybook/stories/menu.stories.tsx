import { Menu, MenuActions, MenuChoice, MenuLinks, type MenuProps } from "@datacrusade1999/riso-tape/react";
import type { JSX, ReactNode } from "react";
import preview from "../.storybook/preview";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} />
  </svg>
);

const PAGES = [
  { label: "Overview", href: "#overview", current: true },
  { label: "Get started", href: "#start" },
  { label: "Changelog", href: "#changelog" },
];
const ORDER = [
  { value: "new", label: "Newest first" },
  { value: "old", label: "Oldest first" },
  { value: "name", label: "By name" },
];
const DO = [
  { label: "Copy link", icon: <Icon d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />, onSelect: () => {} },
  { label: "Duplicate", icon: <Icon d="M9 9h11v11H9zM5 15H4V4h11v1" />, onSelect: () => {} },
];
const DELETE = [{ label: "Delete playlist", destructive: true, onSelect: () => {} }];

/** Opens the menus inside, as a press on each button would. */
const open = (el: HTMLElement | null) => {
  for (const details of el?.querySelectorAll("details") ?? []) details.open = true;
};

type Looks = Pick<MenuProps, "currentLook" | "dangerLook" | "phone" | "align">;

const Pages = (looks: Looks) => (
  <Menu label="Docs" {...looks}>
    <MenuLinks label="Docs" items={PAGES} />
  </Menu>
);
const Sort = (looks: Looks) => (
  <Menu label="Sort" {...looks}>
    <MenuChoice label="Sort by" options={ORDER} defaultValue="new" />
  </Menu>
);
const More = (looks: Looks) => (
  <Menu label="More" {...looks}>
    <MenuActions items={DO} />
    <MenuActions items={DELETE} />
  </Menu>
);

/** One menu to a column, with room for its list. */
const Row = ({ children }: { children: ReactNode }): JSX.Element => (
  <div ref={open} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gridAutoRows: "300px", gap: "var(--rt-space-24)" }}>
    {children}
  </div>
);

const Jobs = (): JSX.Element => (
  <Row>
    <Pages />
    <Sort />
    <More />
  </Row>
);

const meta = preview.meta({ title: "Components/Menu", component: Menu, parameters: { layout: "padded" } });

/** Places to go, a choice of one, and things to do. */
export const Overprint = meta.story({ render: () => <Jobs /> });

/** Bands on Aurora. */
export const Bands = meta.story({ globals: { theme: "bands", ground: "aurora" }, render: () => <Jobs /> });

/** Gazette. */
export const Gazette = meta.story({ globals: { theme: "gazette", ground: "gazette" }, render: () => <Jobs /> });

/** The opt-in looks: a tick alone, a bar at the start, and a red row. */
export const Looks = meta.story({
  render: () => (
    <Row>
      <Sort currentLook="tick" />
      <Pages currentLook="bar" />
      <More dangerLook="fill" />
    </Row>
  ),
});

/** The opt-in sheet on a phone. On a wider screen it opens under its button, like the others. */
export const Sheet = meta.story({
  render: () => (
    <div ref={open} style={{ minBlockSize: 360 }}>
      <More phone="sheet" />
    </div>
  ),
});

/** Closed, one at each end of a row: the lists stay on the screen. */
export const Ends = meta.story({
  render: () => (
    <div style={{ display: "flex", justifyContent: "space-between", minBlockSize: 360 }}>
      <Sort />
      <More />
    </div>
  ),
});
