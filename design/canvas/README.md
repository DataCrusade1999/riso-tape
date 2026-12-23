# Design canvas

A copy of the boards riso-tape's decisions came from. The live canvas is the source:
<https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx> (private to the owner).

The `.dc.html` files are the canvas's board files and `canvas.json` its layout. They render only inside the canvas, so open the link to see them. Keep this copy so the boards are versioned with the code and readable offline. The canvas is public through this folder: boards carry no personal names, domains, emails or initials (placeholders such as "Your Name" and `example.com` stand in).

riso-tape has three themes, **Overprint**, **Bands** (`DESIGN.md` 13) and **Gazette** (`DESIGN.md` 14). Since 2026-12-13 the canvas has one page per theme (owner's call; it replaces the paired Overprint and Bands rows):

- **Cover**: one intro screen per theme, and the type boards all three share.
- **Overprint**, **Bands** and **Gazette**: each theme's settled boards, in rows: at its best (the S showcase boards), colour, components and screens; Bands adds its grounds.
- **Experiments**: what was tried, is still in review, or was replaced by a later board, in one band per theme.

Gazette's boards G1 and G5 to G9 are in this copy as they are, with the real 2024 Lok Sabha results they were drawn on (Election Commission of India; map by DataMeet), at the owner's word (2026-12-23, #274). They are examples of a layout, not a source for results: G8's sample candidate and G9's live feed are made up, and G8's Varanasi winners before 2024 are from memory; each says so on the board. Gazette's experiments (G2, G3, G4, G10) and the data-site and research boards (D1, E0, E1, E1m, E1s) stay on the private canvas. This folder's `canvas.json` is the live layout with those boards, and the notes about them, left out.

Board file names keep their original names (for example `Intro-Riso`, `S1-Riso-Reading`): the theme was called Riso until 2026-12-12 and was renamed Overprint so it stands apart from the package name. The `Piece-*` files are small frameless notes placed on the replaced B11 and B12 Bands twins, on the Experiments page, not boards.

Each frame is named `Theme · Name (board) — status`. The status is **Picked** (the owner decided; the board may also carry a navy "Picked" badge on the chosen variant) or **In review**. The boards of the rejected site and the five early directions were deleted from the canvas on 2026-12-12, and the Ballot boards on 2026-12-13; the first two sets stay in this folder's git history.

| Page | Row | Boards | What it decided |
|---|---|---|---|
| Cover | | Intro-Riso, Intro-Bands (the Gazette intro is private) | What each theme is |
| | Shared type | B7 Type lab, B8 Specimen (in review) | Display faces and the "mixed" rules, for every theme |
| Overprint | At its best | S1 Reading, S2 Ops, S3 Print | Long reading, calm dashboards under load and printed matter (Picked) |
| | Colour | B3 Inks | Ink pairs |
| | | B9a Grounds, B9b Rhythm, B9c Screened | Overprint grounds ship as opt-in options (`DESIGN.md` 2.11); section rhythm and screened grounds |
| | | B14 Holo foil, B15 Duo prism | Foil on real parts and Shard bands picked (Overprint add-ons) |
| | Components | B4 Overview, B10 Buttons, B11 Status, B12 Loading | Overprint components |
| | | B22 Toast, error with Retry | Picked (2026-12-12, #98): error toast B (paper with a red head), A and C opt-in; the Retry row as drawn (error, Retrying with the bar, Done); desktop top right, newest on top, at most three; phones bottom, full width |
| | | B23 Switch and Select list | Picked (2026-12-12, #95): Switch C (square with the word beside), A and B opt-in; Select list B (navy active row), A opt-in; phones use the native picker with only the trigger styled |
| | Screens | B1 Liner, B2 Tracklist, B5 DNS tool, B5L Live DNS, B6 Cassette | The Overprint screens |
| | Dark theme | N1 and N1m (front page and dashboard, at 1440 and on a phone), N2 Three choices and the components, N3 Six backgrounds, N4 Deploy and Delete, N5 Buttons on every background | Picked (2026-12-22, #115): Night stock with button look C; the pink panel shadow, pink cassette and flat pink hover bar are the defaults. N2's other options ship as opt-ins; so do the other backgrounds and button looks (#330) |
| | | N10 Six more backgrounds | Picked (2026-12-23, #374): all six are opt-ins (`DESIGN.md` 2.2, #375) |
| | Shadows | B25 Shadows on coloured grounds | Picked (2026-12-22, #103): the ground's own shadow ink, navy on the coarse screen (`DESIGN.md` 2.11) |
| | Components | B26 Title | Picked (2026-12-22, #313): A in every theme, B and C opt-in (`DESIGN.md` 2.5) |
| | | B27 Steps and Disclosure | Picked (2026-12-22, #325): filled squares and the full-width row, the rest opt-in (`DESIGN.md` 3.20 and 3.21) |
| | | B28 Sorting a table on a phone | Picked (2026-12-22, #234): one list, the other two opt-in (`DESIGN.md` 3.13) |
| | | B30 Dot size on 3D objects | Picked (2026-12-23, #275): 2px, 6px opt-in (`DESIGN.md` 4.1) |
| | Type | B31 Smallest size for each display face | Picked (2026-12-23, #104): Tilt Prism and the melted Climate Crisis rise to 56px (`DESIGN.md` 2.6) |
| | Charts | B32 Show as table | Picked (2026-12-23, #390): a link by default, the button and the Chart and Table switch opt-in |
| | Site | B34 The site's header | Picked (2026-12-23, #422): 2, a theme menu with a moon joined to its button, and B, a frame with the theme's shadow round the name; links in the middle, and it stays on scroll. Frames A and C are opt-ins (`DESIGN.md` 3.12); the other two places for Dark stay ideas |
| | Lists | B35 Menu | Picked (2026-12-23, #424): A on every question. The current row filled with a tick, the danger shape on a row that deletes, and under its button on a phone. The other looks are opt-ins, but the red outline (`DESIGN.md` 3.22) |
| Bands | At its best | S4 Launch, S5 First run, S6 Moments | Launches, onboarding and celebration, drops, toasts and friendly errors (Picked) |
| | Colour | B16 Palette and six cuts, B17 Bands pushed further | Full bands, Nile night and Band rule picked; every B17 variant picked, used by context |
| | Components | B21 Components on Aurora | Picked (2026-12-12): option A on every row is the default (two-layer panels, filled status), the band-fill bar is the loading default; the other options ship as opt-ins. Status is teal OK, coral failure |
| | | B33 3D showcase page | Picked (2026-12-23, #412): C, the cut word, at the top and 2, disc piles, for live numbers (`DESIGN.md` 13.7); the other three stay ideas |
| | | B18 Call-to-action buttons, B19 Call-to-action loading | Lift and press with an optional sticker; progress fill with the sticker waiting |
| | | B22 and B23 twins | The Bands error toast (a panel with a coral head), the sticker-knob switch and the ultraviolet active row |
| | Screens | B1, B2, B5, B5L and B6 twins | Bands screens use the Aurora mesh ground |
| | Grounds | B20 Aurora, Lilac pop, Tangerine, Ultraviolet, Holo sheen, Full-band stripes | Aurora mesh picked; the other five stay opt-in |
| | Dark | N6 Four backgrounds, N8 Components on Aurora night | Picked (2026-12-22, #333): Aurora night, with Cancel as an ultraviolet fill in a dotted lilac edge (`DESIGN.md` 13.6). The other backgrounds are opt-ins (#336) |
| | | N11 Nine more backgrounds | Picked (2026-12-23, #374): all nine are opt-ins (`DESIGN.md` 13.6, #376) |
| | Shadows | B24 Under dialogs and the command bar | Picked (2026-12-22, #339): the two panel layers (`DESIGN.md` 13.4) |
| | Data | B29 Data inks, dots and rules | Picked (2026-12-22, #341): ultraviolet and bubblegum, dots and rules in Nile (`DESIGN.md` 13.4) |
| Gazette | | G1 theme, G5 to G9 components, data primitives, tables, geography and motion | Approved (2026-12-13), on the real 2024 results (`DESIGN.md` 14). With made-up data, every component is in Storybook and on the playground's Gazette page |
| | Dark | N7 Four backgrounds and two ways to hold data, N9 Components on night lilac | Picked (2026-12-22, #333): night lilac, with data on a light paper sheet (`DESIGN.md` 14.10). Made-up data, so these two are in this copy. The rest are opt-ins (#336) |
| | Pages | N12 Seven more pages, light and dark | Picked (2026-12-23, #374): all ship, with Spearmint as the default page and Banknote emerald its dark partner (#377). Made-up data |
| Showcase site | One row on each theme page | W1 and W1m (the page at 1440 and on a phone), W2 Cassette colourings (Bands, Gazette), W3 CodeBlock (all three) | The showcase site, one theme per route (2026-12-20). Picked: theme tabs set apart from the Docs links, no phone bottom bar; cassette defaults ultraviolet shell with gold outlines (Bands) and carbon shell (Gazette), the others opt-in (#304); CodeBlock option 1, label bar, in every theme, option 2 opt-in (#306). These Gazette boards show no real-world data, so they are in this copy. W5 and W5m (Overprint page only) are a docs page for one component at 1440 and on a phone, chosen for the owner on 2026-12-23 (#350) and open to change. W6 and W6m are the code editor at `/play/`, chosen the same way (#354); W7 and W7m are its suggestions, tips and console (#358) |
| | The site and docs, next (Overprint page) | W8 Heroes, W8m Phone header, W9 Theme and search in the docs, W10 Backgrounds page | Picked (2026-12-23): the three heroes and the Dark button as drawn (#382, #383), phone header A (#387) and the theme control changes the page you are on (A, #386), search in the header (#384) and every background inside the docs (#378), all built |
| Experiments | Overprint | B13 Loud grounds (in review), D1 and E1 (private) | Loud grounds not part of the system yet (`DESIGN.md` 2.12) |
| | Bands | B10 to B12 twins (replaced by B21), B3, B4, B9b, B9c, B14 and B15 twins | Plain recolours, not picked (2026-12-23, #206) |
| | Gazette | G2, G3, G4, G10, E0 (private) | Not in this copy |

## Review loop

Visual changes are drawn on the canvas first, as a new or changed board, and the owner gives an opinion there. Once a board is agreed, the spec (`DESIGN.md`), the tokens and the code follow, and the copy here is refreshed in the same PR. There is one canvas. A board gets a twin in another theme only when the component ships there and looks different (owner, 2026-12-23, #280); otherwise one board, titled "All themes", stands for every theme. Settled boards go on their theme's page; experiments go on the Experiments page, in their theme's band, and move to the theme's page once the owner picks them.
