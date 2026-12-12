# Design canvas

A copy of the boards riso-tape's decisions came from. The live canvas is the source:
<https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx> (private to the owner).

The `.dc.html` files are the canvas's board files and `canvas.json` its layout. They render only inside the canvas, so open the link to see them. Keep this copy so the boards are versioned with the code and readable offline.

The canvas is laid out like a Figma file: a Cover page, then one page per area. Each frame is named `Area / Name (board) — status`, where the status is Decided or In review. The boards of the rejected site and the five early directions were deleted from the canvas on 2026-12-12; they stay in this folder's git history.

| Page | Board | What it decided |
|---|---|---|
| Cover | Cover | Title, summary and page list |
| Foundations / Colour | B3 Inks | The ink pairs and contrast |
| | B9a–c Grounds | Grounds: all of them ship as opt-in options, paper stays the default; section rhythm is a pattern (DESIGN.md 2.11) |
| | B13 Loud grounds | Glitter, foil and coloured-stock grounds (in review) |
| Foundations / Type | B7 Type lab | The spooky and funky display faces, and the "mixed" rules |
| | B8 Type specimen | Review board for the docs `/type/` page (in review) |
| Components | B4 Components | Buttons, fields, chips, cards, the desktop type scale |
| | B10 Buttons | Ghost (dotted hover default; sunk fill and underline opt-in), danger, quiet danger |
| | B11 Status | Cached (dashed deep, stacked discs); Down in red on B4 and B5L |
| | B12 Loading | Button loading: ink bar by default; stepping squares and reels opt-in |
| Screens | B1 Liner, B2 Tracklist | Direction B layouts |
| | B5 Tool screen, B5L Live DNS | The DNS tool screen and its live panel |
| | B6 Cassette 3D | The 3D cassette hero |

## Review loop

Visual changes are drawn on the canvas first, as a new or changed board, and the owner gives an opinion there. Once a board is agreed, the spec (`DESIGN.md`), the tokens and the code follow, and the copy here is refreshed in the same PR. There is one canvas: new experiments go on it as new boards, never on a separate canvas.
