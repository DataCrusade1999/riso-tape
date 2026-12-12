# Design canvas

A copy of the boards riso-tape's decisions came from. The live canvas is the source:
<https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx> (private to the owner).

The `.dc.html` files are the canvas's board files and `canvas.json` its layout. They render only inside the canvas, so open the link to see them. Keep this copy so the boards are versioned with the code and readable offline. The canvas is public through this folder: boards carry no personal names, domains, emails or initials (placeholders such as "Your Name" and `example.com` stand in).

riso-tape has two themes, **Overprint** and **Bands** (`DESIGN.md` 13). The canvas is laid out like a Figma file:

- **Cover**: one intro screen per theme.
- **Showcase**: situations where each theme is at its best, with a note listing each theme's add-ons. Overprint on top, Bands below.
- **Colour, Type (shared), Components, Screens**: paired rows, the Overprint board on top and its Bands twin directly below in the same column, so the two can be compared. Extras one theme has and the other lacks are listed in a note on that page.

Board file names keep their original names (for example `Intro-Riso`, `S1-Riso-Reading`): the theme was called Riso until 2026-12-12 and was renamed Overprint so it stands apart from the package name. The `Piece-*` files are small frameless notes placed on the Components page, not boards.

Each frame is named `Theme · Name (board) — status`. The status is **Picked** (the owner decided; the board may also carry a navy "Picked" badge on the chosen variant) or **In review**. The boards of the rejected site and the five early directions were deleted from the canvas on 2026-12-12; they stay in this folder's git history.

| Page | Overprint board | Bands board | What it decided |
|---|---|---|---|
| Cover | Intro-Riso | Intro-Bands | What each theme is |
| Showcase | S1 Reading, S2 Ops, S3 Print | S4 Launch, S5 First run, S6 Moments | Overprint for long reading, calm dashboards under load and printed matter; Bands for launches, onboarding and celebration, drops, toasts and friendly errors (all Picked) |
| Colour | B3 Inks | B3 twin | Ink pairs; the Bands twin works out every Bands text pair |
| | B9a Grounds | B16 Palette and six cuts | Overprint grounds ship as opt-in options (`DESIGN.md` 2.11); Bands palette, with Full bands, Nile night and Band rule picked |
| | B9b Rhythm, B9c Screened | twins | Section rhythm and screened grounds |
| | B13 Loud grounds (in review) | B17 Bands, pushed further | Every B17 variant picked, used by context |
| | B14 Holo foil | twin | Foil on real parts picked (Overprint add-on) |
| | B15 Duo prism | twin | Shard bands picked (Overprint add-on) |
| Type (shared) | B7 Type lab, B8 Specimen (in review) | (shared) | Display faces and the "mixed" rules, for both themes |
| Components | B4 Overview, B10 Buttons, B11 Status, B12 Loading | twins (recoloured, in review) | Overprint components; Bands status is teal OK, coral failure |
| | | B18 Call-to-action buttons | Bands extra: lift and press, with an optional sticker |
| | | B19 Call-to-action loading | Bands extra: progress fill with the sticker waiting |
| | | B21 Components on Aurora | Picked (2026-12-12): the B10 to B12 twins on Aurora, replacing the plain recolours. Option A on every row is the default (two-layer panels, filled status), the band-fill bar is the loading default; the other options ship as opt-ins |
| | B22 Toast, error with Retry | twin | Picked (2026-12-12, #98): error toast B (paper with a red head; Bands, a panel with a coral head), A and C opt-in; the Retry row as drawn (error, Retrying with the bar, Done); desktop top right, newest on top, at most three; phones bottom, full width |
| | B23 Switch and Select list | twin | Picked (2026-12-12, #95): Switch C (square with the word beside; Bands, the sticker knob), A and B opt-in; Select list B (navy active row; Bands, ultraviolet), A opt-in; phones use the native picker with only the trigger styled |
| Screens | B1 Liner, B2 Tracklist, B5 DNS tool, B5L Live DNS, B6 Cassette | twins on Aurora | Bands screens use the Aurora mesh ground |
| | | B20 Ground options | Aurora mesh picked; Lilac pop, Tangerine, Ultraviolet, Holo sheen and Full-band stripes stay opt-in |

## Review loop

Visual changes are drawn on the canvas first, as a new or changed board, and the owner gives an opinion there. Once a board is agreed, the spec (`DESIGN.md`), the tokens and the code follow, and the copy here is refreshed in the same PR. There is one canvas: new experiments go on it as new boards, never on a separate canvas.
