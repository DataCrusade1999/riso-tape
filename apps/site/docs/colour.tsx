import type { ReactNode } from "react";
import { Disclosure, Table, TableBody, TableCaption, TableCell, TableHead, TableHeaderCell, TableRow } from "@datacrusade1999/riso-tape/react";
import { tokens } from "@datacrusade1999/riso-tape/tokens";
import { contrast } from "./contrast";
import { Part } from "./part";
import { Text } from "./text";

/** A colour role: what it is for, and what its contrast is measured against. */
interface Role {
  role: string;
  use: string;
  /** The colour on it, such as the words on a fill. */
  ink?: string;
  /** What it is printed on. "page" is the page or a panel, whichever is harder to read on. */
  on?: string;
  /** Text needs 4.5. The rest are shapes and lines, which a word or another mark goes with. */
  text?: boolean;
}

/** Every role but the data ones. A test fails when a theme has one that is missing here. */
export const ROLES: Role[] = [
  { role: "surface.page", use: "The page", ink: "text.primary", text: true },
  { role: "surface.raised", use: "Panels, cards and dialogs", ink: "text.primary", text: true },
  { role: "surface.sunk", use: "Code and quiet rows", ink: "text.primary", text: true },
  { role: "text.primary", use: "All text", on: "page", text: true },
  { role: "text.secondary", use: "Helper text", on: "page", text: true },
  { role: "text.disabled", use: "Disabled and placeholder text, never on a dark panel", on: "surface.page", text: true },
  { role: "link.default", use: "Links, always underlined", on: "page", text: true },
  { role: "link.hover", use: "A link under the pointer", on: "page", text: true },
  { role: "link.underline-hover", use: "The line under a link that is pointed at", on: "page" },
  { role: "border.strong", use: "Frames of panels, fields and buttons", on: "page" },
  { role: "border.rule", use: "The thick rule under a header", on: "page" },
  { role: "border.outline", use: "Thin and dotted outlines", on: "page" },
  { role: "border.disabled", use: "The outline of a disabled control", on: "page" },
  { role: "border.row", use: "Dotted lines between rows", on: "page" },
  { role: "fill.primary", use: "The main button, and what is chosen", ink: "fill.on-primary", text: true },
  { role: "fill.on-primary", use: "Words on the main fill", on: "fill.primary", text: true },
  { role: "fill.secondary", use: "A second fill", ink: "fill.on-secondary", text: true },
  { role: "fill.on-secondary", use: "Words on the second fill", on: "fill.secondary", text: true },
  { role: "shadow.primary", use: "The hard shadow of the main button and of panels", on: "page" },
  { role: "shadow.secondary", use: "The hard shadow of other buttons", on: "page" },
  { role: "shadow.confirm", use: "The shadow of something done or switched on", on: "page" },
  { role: "focus.ring", use: "The ring around what the keyboard is on", on: "page" },
  { role: "selected.row", use: "A chosen row", ink: "selected.text", text: true },
  { role: "selected.bar", use: "The bar at the edge of a chosen row", on: "selected.row" },
  { role: "selected.text", use: "Words on a chosen row", on: "selected.row", text: true },
  { role: "state.ok", use: "OK, such as On, Up or Live", ink: "state.on-ok", text: true },
  { role: "state.on-ok", use: "Words on OK", on: "state.ok", text: true },
  { role: "state.down", use: "Down, with a square", ink: "state.on-down", text: true },
  { role: "state.on-down", use: "Words on Down", on: "state.down", text: true },
  { role: "state.danger", use: "Errors and deleting, with a triangle", ink: "state.on-danger", text: true },
  { role: "state.on-danger", use: "Words on an error", on: "state.danger", text: true },
  { role: "state.info", use: "Something to know", on: "page" },
  { role: "state.live", use: "The mark beside the word Live", on: "page" },
  { role: "overprint", use: "Where two inks lie over each other", on: "page" },
];

type Colours = { [name: string]: string | Colours };
export type Scheme = keyof typeof tokens.color;

const hex = (scheme: Scheme, role: string) => role.split(".").reduce<string | Colours>((at, key) => (at as Colours)[key]!, tokens.color[scheme] as Colours) as string;
const cssVar = (role: string) => `--rt-color-${role.replaceAll(".", "-")}`;

export function ratio(scheme: Scheme, { role, ink, on }: Role): number {
  const own = hex(scheme, role);
  if (ink) return contrast(hex(scheme, ink), own);
  return Math.min(...(on === "page" ? ["surface.page", "surface.raised"] : [on!]).map((under) => contrast(own, hex(scheme, under))));
}

/** A colour, with its label ink on it if it has one. */
function Swatch({ colour, ink }: { colour: string; ink?: string }) {
  return (
    <span className="docs-ink__swatch" style={{ background: colour, color: ink }} aria-hidden="true">
      {ink && "Aa"}
    </span>
  );
}

function Roles({ name, light, dark }: { name: string; light: Scheme; dark: Scheme }) {
  return (
    <Disclosure summary={`Every ${name} role, light and dark`}>
      <Table className="docs-roles">
        <TableCaption visuallyHidden>{name}&apos;s colour roles, with their contrast in light and dark</TableCaption>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Role</TableHeaderCell>
            <TableHeaderCell>Light</TableHeaderCell>
            <TableHeaderCell>Dark</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {ROLES.map((role) => (
            <TableRow key={role.role}>
              {/* DataTable's row heading. DataTable itself takes functions, which a server page can't pass. */}
              <th scope="row" className="rt-table__td rt-table__rowhead">
                {role.use}
                <code>{cssVar(role.role)}</code>
              </th>
              {[light, dark].map((scheme) => (
                <TableCell key={scheme}>
                  <span className="docs-roles__colour">
                    <Swatch colour={hex(scheme, role.role)} ink={role.ink && hex(scheme, role.ink)} />
                    {ratio(scheme, role).toFixed(2)}
                  </span>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Disclosure>
  );
}

const on = (a: string, b: string) => contrast(a, b).toFixed(1);

const THEMES: { id: string; name: string; light: Scheme; dark: Scheme; lead: string; rules: ReactNode[] }[] = [
  {
    id: "overprint",
    name: "Overprint",
    light: "light",
    dark: "dark",
    lead: "Two inks, blue and fluorescent pink, on cool paper. Everything else is navy.",
    rules: [
      <>Pink never carries text. It is {on(tokens.ink.pink, tokens.paper.base)} on paper, too light to read, so it marks things instead.</>,
      <>Red means a failure or deleting something, and nothing else, so one red mark on a calm page is seen at once.</>,
      <>There is no green. Working is the normal state and stays quiet.</>,
    ],
  },
  {
    id: "bands",
    name: "Bands",
    light: "bands",
    dark: "bands-dark",
    lead: "Five loud inks, on an Aurora page. What people read sits on paper panels.",
    rules: [
      <>Teal is OK and coral is a failure, each a fill with a navy word and a shape. As a stripe or a shadow the same two mean nothing, so it is the word that tells.</>,
      <>On paper only navy and Nile blue are text. Teal is {on(tokens.band.teal, tokens.paper.base)} there: the other inks are for fills with a checked word on them.</>,
      <>In the dark, gold and pale lilac carry words too. Gold is the link colour.</>,
    ],
  },
  {
    id: "gazette",
    name: "Gazette",
    light: "gazette",
    dark: "gazette-dark",
    lead: "Carbon type and raised paper on a spearmint page, so the only loud colours are the data's.",
    rules: [
      <>Data inks are for data. They never carry text or a status, so a group&apos;s red and a failure never look like the same thing.</>,
      <>Links are press blue and always underlined, and press blue is never a group&apos;s colour.</>,
      <>A failure is a lighter red than any data ink: a fill with a carbon word and a triangle.</>,
      <>Pink is left for the line under the current page and the live dot. It never stands for data.</>,
    ],
  },
];

const INKS = Object.keys(tokens.data.ink);
const data = tokens.color.light.data as Record<string, string>;

/** The fills of the data layer, each with its label ink. They are the same in every theme. */
export const DATA: { title: string; use: string; rows: { fill: string; name: string }[] }[] = [
  { title: "Groups", use: "Eight inks, always used in this order. They don't start over: past eight groups, the rest go in Other.", rows: INKS.map((ink, i) => ({ fill: `cat-${i + 1}`, name: ink[0]!.toUpperCase() + ink.slice(1) })) },
  { title: "Little to much", use: "One ramp, for a margin or a density.", rows: [1, 2, 3, 4, 5].map((n) => ({ fill: `margin-${n}`, name: `Margin ${n}` })) },
  { title: "One way or the other", use: "Two ramps from a grey middle, for a change up or down.", rows: [1, 2, 3, 4, 5].map((n) => ({ fill: `swing-${n}`, name: `Swing ${n}` })) },
];

export function Colour() {
  return (
    <>
      <Part id="roles" title="Colours have jobs">
        <p>
          Use the role, not the ink: a role changes with the theme and with dark, and every pair a role is meant for is checked for contrast on each change. The numbers here are worked out from the tokens. Text needs 4.5; lines and shapes can have less, because a word or another mark always goes with them.
        </p>
        <p>In every theme a status has a word and a shape. Around one man in twelve can&apos;t rely on colour.</p>
      </Part>
      {THEMES.map(({ id, name, light, dark, lead, rules }) => (
        <Part key={id} id={id} title={name}>
          <p>{lead}</p>
          <ul className="docs-rows">
            {rules.map((rule, i) => (
              <li key={i}>{rule}</li>
            ))}
          </ul>
          <Roles name={name} light={light} dark={dark} />
        </Part>
      ))}
      <Part id="data" title="The data inks">
        <p>
          <Text>Groups in a chart, a table or a map take their colour from eight inks that every theme shares. They never carry text: a word on one is in its label ink, `--rt-color-data-on-…`. On a dark page the data keeps its inks and sits on a light sheet. See [Legend and swatches](legend).</Text>
        </p>
        {DATA.map(({ title, use, rows }) => (
          <div key={title} className="docs-data">
            <h3>{title}</h3>
            <p>{use}</p>
            <ul className="docs-rows">
              {rows.map(({ fill, name }) => {
                const [colour, ink] = [data[fill]!, data[`on-${fill}`]!];
                return (
                  <li key={fill} className="docs-ink">
                    <Swatch colour={colour} ink={ink} />
                    <b>{name}</b>
                    <span>
                      {contrast(colour, ink).toFixed(2)} with {ink === tokens.gazette.carbon ? "carbon" : "paper"} on it
                    </span>
                    <code>{cssVar(`data.${fill}`)}</code>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </Part>
    </>
  );
}
