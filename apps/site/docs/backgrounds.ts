import { tokens } from "@datacrusade1999/riso-tape/tokens";
import type { SiteTheme } from "../lib/themes";
import type { Scheme } from "./colour";
import { contrast } from "./contrast";

/** Everything the picker shows of one background. Worked out on the server, so the page doesn't load the tokens. */
export interface Background {
  id: string;
  theme: SiteTheme;
  dark: boolean;
  name: string;
  /** What it suits, and what to keep off it. */
  note: string;
  /** The attributes that give it. */
  attributes: Record<`data-${string}`, string>;
  code: string;
  /** What may be written on the background itself. Everything else goes on a panel. */
  words: "text" | "headline" | "none";
  /** What is on what, the least it needs, and what it has. */
  contrast: [pair: string, needs: number, has: number][];
}

type Entry = [id: string, name: string, note: string];

const { ink, band, ground, night, gazette, dither, color } = tokens;

// The colour under the dots of a screen, at the ink's lightest shade.
const dotted = ({ surface, dot }: { surface: string; dot: string }) =>
  `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(dot.slice(i, i + 2), 16) * Number(dither.shade.light) + Number.parseInt(surface.slice(i, i + 2), 16) * (1 - Number(dither.shade.light))).toString(16).padStart(2, "0")).join("")}`;

/** Where a background has more than one colour, all that words can lie on. The hardest one counts. */
const UNDER: Partial<Record<string, string[]>> = {
  "screen-blue": [ground["screen-blue"].surface, dotted(ground["screen-blue"])],
  "screen-pink": [ground["screen-pink"].surface, dotted(ground["screen-pink"])],
  aurora: [band["lilac-pale"], band.bubblegum, band.peach, band.lilac, band.tangerine, band.blush],
  "aurora-night": [band.night.ground, band.night["glow-magenta"], band.night["glow-violet"], band.night["glow-nile"]],
  holo: [band["holo-lilac"], band["holo-sky"], band["holo-cream"]],
  "split-fountain": [gazette.rani, gazette.raised, gazette.aqua],
};

const WORDS: Partial<Record<string, Background["words"]>> = { blue: "headline", "screen-double": "none", "screen-coarse": "none", stripes: "none" };

const LOOKS: Record<SiteTheme, Record<"light" | "dark", { scheme: Scheme; attributes: Background["attributes"]; html: string }>> = {
  overprint: {
    light: { scheme: "light", attributes: { "data-theme": "light" }, html: `lang="en"` },
    dark: { scheme: "dark", attributes: { "data-theme": "dark" }, html: `data-theme="dark"` },
  },
  bands: {
    light: { scheme: "bands", attributes: { "data-theme": "bands" }, html: `data-theme="bands"` },
    dark: { scheme: "bands-dark", attributes: { "data-theme": "bands", "data-scheme": "dark" }, html: `data-theme="bands" data-scheme="dark"` },
  },
  gazette: {
    light: { scheme: "gazette", attributes: { "data-theme": "gazette" }, html: `data-theme="gazette"` },
    dark: { scheme: "gazette-dark", attributes: { "data-theme": "gazette", "data-scheme": "dark" }, html: `data-theme="gazette" data-scheme="dark"` },
  },
};

type GroundName = keyof typeof ground;
interface Paper {
  ground: string;
  raised: string;
  sunk: string;
  dim?: string;
}

function pairs(theme: SiteTheme, dark: boolean, page: { text: string; link: string; under: string[] }, panel: string, well: string, dim: string, words: Background["words"]): Background["contrast"] {
  const c = color[LOOKS[theme][dark ? "dark" : "light"].scheme];
  const on = (fore: string, under: string[]) => Math.min(...under.map((back) => contrast(fore, back)));
  const list: Background["contrast"] = [];
  if (words === "headline") list.push(["Headline on page", 3, on(page.text, page.under)]);
  if (words === "text") list.push(["Text on page", 4.5, on(page.text, page.under)], ["Link on page", 4.5, on(page.link, page.under)]);
  list.push(["Text on panel", 4.5, on(c.text.primary, [panel])], ["Link on panel", 4.5, on(c.link.default, [panel])], ["Placeholder in a field", 4.5, on(dim, [dark ? well : panel])]);
  if (dark) list.push(["Down on panel", 3, on(c.state.down, [panel])], [theme === "overprint" ? "Pink on panel" : "Live mark on panel", 3, on(c.state.live, [panel])]);
  if (dark && theme === "overprint") list.push(["Blue in a chart", 3, on(ink.blue, [well])]);
  return list;
}

/** A dark page, or a light page of Gazette's: the paper changes and the inks stay. */
function page(theme: SiteTheme, dark: boolean, [id, name, note]: Entry, paper: Paper, attribute?: "data-rt-night" | "data-rt-page"): Background {
  const look = LOOKS[theme][dark ? "dark" : "light"];
  const c = color[look.scheme];
  return {
    id,
    theme,
    dark,
    name,
    note,
    words: "text",
    attributes: { ...look.attributes, ...(attribute && { [attribute]: id }) },
    code: `<html ${look.html}${attribute ? ` ${attribute}="${id}"` : ""}>`,
    contrast: pairs(theme, dark, { text: c.text.primary, link: c.link.default, under: [paper.ground] }, paper.raised, paper.sunk, paper.dim ?? c.text.disabled, "text"),
  };
}

/** What a section is printed on, by `data-rt-ground`. */
function section(theme: SiteTheme, dark: boolean, [id, name, note]: Entry, { of = id as GroundName, whole = false }: { of?: GroundName; whole?: boolean } = {}): Background {
  const look = LOOKS[theme][dark ? "dark" : "light"];
  const c = color[look.scheme];
  const { text, link, surface } = ground[of];
  const words = WORDS[id] ?? "text";
  return {
    id,
    theme,
    dark,
    name,
    note,
    words,
    attributes: { ...look.attributes, "data-rt-ground": id },
    code: whole ? `<html ${look.html}>\n  <body data-rt-ground="${id}">` : `<section ${theme === "overprint" && !dark ? "" : `${look.html} `}data-rt-ground="${id}">`,
    contrast: pairs(theme, dark, { text, link, under: UNDER[of] ?? [surface] }, c.surface.raised, c.surface.sunk, c.text.disabled, words),
  };
}

const NIGHTS: Record<SiteTheme, Entry[]> = {
  overprint: [
    ["navy-ink", "Navy ink", "The text ink as a page. Quiet, and good for long reading."],
    ["black-card", "Black card", "The most contrast of all. Good for screens in a dark room; both inks still have to be on the page."],
    ["charcoal", "Charcoal", "Warm grey, for tools that stay open all day."],
    ["deep-blue", "Deep blue", "Colder and darker than the default. Good for dashboards."],
    ["plum", "Plum", "A soft violet black. Pink and blue both stand out on it."],
    ["electric-ultramarine", "Electric ultramarine", "Loud blue, for a landing page. Tiring under long text."],
    ["orchid-ink", "Orchid ink", "For launches and posters. Close to pink, so a pink shadow shows less here."],
    ["royal-violet", "Royal violet", "Orchid ink's calmer neighbour, and fine for reading."],
    ["burnt-umber", "Burnt umber", "Brown card, like old print. Good for archives and essays."],
    ["oxblood-ink", "Oxblood ink", "A dark red page. Not for status pages, where red has to mean a failure."],
    ["lacquer-vermilion", "Lacquer vermilion", "The loudest red. For a poster or a cover, not for a page with errors on it."],
  ],
  bands: [
    ["ultraviolet", "Ultraviolet", "Aurora night without its glows. The safe flat choice."],
    ["berry", "Berry", "Warm and rich, for music and events."],
    ["violet-blue", "Violet blue", "Cooler than the default, and good for dashboards."],
    ["club-fuchsia", "Club fuchsia", "As loud as it gets. For one screen, not a whole site."],
    ["strobe-blue", "Strobe blue", "Bright blue, for countdowns and launches. Too bright for long text."],
    ["arcade-cobalt", "Arcade cobalt", "A steady blue that lets gold and pink do the shouting."],
    ["abyssal-teal", "Abyssal teal", "Deep teal. OK is teal too, so its word and tick do the work."],
    ["pine-velvet", "Pine velvet", "The darkest green, and calm. OK is close to it, so its word and tick do the work."],
    ["acid-chartreuse", "Acid chartreuse", "Olive, with gold links glowing on it. For something odd on purpose."],
    ["cassette-amber", "Cassette amber", "Brown and gold, like a tape deck. Good for audio."],
    ["carnival-vermilion", "Carnival vermilion", "Hot red-orange. A failure is close to it, so keep it off status pages."],
    ["crimson-vinyl", "Crimson vinyl", "Deep red, for a premiere. Keep it off status pages as well."],
  ],
  gazette: [
    ["night-lilac", "Night lilac", "The dark partner of the lilac page. Quiet, for long tables."],
    ["brass-ledger", "Brass ledger", "Citron's partner: old brass, warm under white type."],
    ["prussian-ledger", "Prussian ledger", "Blueprint aqua's partner, and the coolest. Good for maps."],
    ["mahogany-folio", "Mahogany folio", "Tangerine's partner: dark wood, for archives."],
    ["aubergine-file", "Aubergine file", "Orchid stamp's partner, with the most contrast of the nine."],
    ["carmine-archive", "Carmine archive", "Peony's partner. A dark red, so a failure needs its triangle."],
    ["mulberry", "Mulberry", "The loudest of the nine, for a cover page."],
    ["deep-teal", "Deep teal", "Calm and cool. Not under a swing map: one end of that scale is teal."],
    ["carbon", "Carbon", "The text ink as a page, for the least colour around the data."],
  ],
};

const PAGES: Entry[] = [
  ["lilac", "Lilac", "Gazette as it first was. Soft, and easy to read for long."],
  ["citron", "Citron", "Loud yellow-green, for a results night."],
  ["blueprint-aqua", "Blueprint aqua", "Cool and technical. Good for maps and drawings."],
  ["tangerine", "Tangerine", "Warm and light, for culture and events."],
  ["orchid-stamp", "Orchid stamp", "A bright pink-violet, for a cover page."],
  ["peony", "Peony", "Pale pink, like a financial newspaper."],
  ["pistachio", "Pistachio", "The palest, with the most contrast. In the dark it has the default page."],
];

const LIGHT: Paper = { ground: gazette.spearmint, raised: gazette.raised, sunk: gazette.sunk };

/** Every background in the package, by theme, light and dark. The first of each is its default. A test compares this with the package's CSS. */
export const BACKGROUNDS: Background[] = [
  { ...section("overprint", false, ["paper", "Paper", "Cool paper, the default. The hero and long reading stay on it."]), code: `<html lang="en">` },
  section("overprint", false, ["sunk", "Sunk", "Footers and quiet bands."]),
  section("overprint", false, ["wash-blue", "Blue wash", "Every other band of a long page, and sidebars."]),
  section("overprint", false, ["wash-pink", "Pink wash", "A highlight, such as what is new."]),
  section("overprint", false, ["sky", "Sky", "A loud hero. Links are navy here, as deep blue is too faint on it."]),
  section("overprint", false, ["pink", "Pink", "A strip of short words, such as a live banner. One a page."]),
  section("overprint", false, ["blue", "Blue", "One headline at 24px or more, and nothing smaller. One a page."]),
  section("overprint", false, ["overprint", "Overprinted", "A dark section on a light page: where the two inks lie over each other."]),
  section("overprint", false, ["screen-blue", "Blue screen", "Fine blue dots. A quiet texture that words can sit on."]),
  section("overprint", false, ["screen-pink", "Pink screen", "The same in pink, a little warmer."]),
  section("overprint", false, ["screen-double", "Double screen", "Two inks off register. Decoration: words go on a card."]),
  section("overprint", false, ["screen-coarse", "Coarse screen", "Paper dots in a blue flood, for a hero that looks printed. Words go on a card."]),
  page("overprint", true, ["night-stock", "Night stock", "The default. Dark blue paper that both inks print on."], night),
  ...NIGHTS.overprint.map((entry) => page("overprint", true, entry, night.option[entry[0] as keyof typeof night.option], "data-rt-night")),

  section("bands", false, ["aurora", "Aurora", "The default for a Bands page. Whatever people read sits on paper panels."], { whole: true }),
  section("bands", false, ["lilac-pop", "Lilac pop", "Lilac with a dot screen and stripes in two corners. For a sign-up."]),
  section("bands", false, ["tangerine", "Tangerine", "Flat orange, for one loud section."]),
  section("bands", false, ["ultraviolet", "Ultraviolet", "Dark violet on a light page. Words on it are paper."]),
  section("bands", false, ["holo", "Holo sheen", "A pale sheen with glitter, for something special."]),
  section("bands", false, ["stripes", "Stripes", "All five bands. Words never sit on a stripe, so they go on a card."]),
  section("bands", true, ["aurora", "Aurora night", "The default. The same Aurora after dark, glowing at its edges."], { of: "aurora-night", whole: true }),
  ...NIGHTS.bands.map((entry) => page("bands", true, entry, band.night.option[entry[0] as keyof typeof band.night.option], "data-rt-night")),

  section("gazette", false, ["gazette", "Spearmint", "The default. Fresh, and far from every data ink."], { whole: true }),
  ...PAGES.map((entry) => page("gazette", false, entry, { ...LIGHT, ground: gazette.page.option[entry[0] as keyof typeof gazette.page.option] }, "data-rt-page")),
  section("gazette", false, ["split-fountain", "Split fountain", "Pink into aqua, for the hero alone. Links on it are carbon."]),
  section("gazette", true, ["gazette", "Banknote emerald", "The default, and spearmint's partner."], { of: "gazette-night", whole: true }),
  ...NIGHTS.gazette.map((entry) => page("gazette", true, entry, gazette.night.option[entry[0] as keyof typeof gazette.night.option], "data-rt-night")),
];
