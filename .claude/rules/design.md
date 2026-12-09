---
paths:
  - DESIGN.md
  - design/**
  - "**/*.css"
  - "**/*.html"
  - site/**
  - apps/storybook/**
  - packages/core/src/react/**
  - playground/src/**
---

# Visual rules

`DESIGN.md` is the spec; section 11 records decisions and defaults, and STATUS "Decisions made" holds the owner's calls. Check both before any visual change. Owner decisions prevail over any outside roadmap.

- **Canvas first.** A new or changed look starts as a board on the design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx). The owner gives an opinion there; only then do `DESIGN.md`, the tokens and the code change, and the repo copy in `design/canvas/` is refreshed. Every explored variant that passes the rules ships as an opt-in option, with the owner's pick as the default. *(Not checked.)*
- **Pink never carries readable text** and never carries information alone (2.74:1 on paper). It is a fill, a shadow, a ghost, the current-page underline and a hover underline, always with a second cue. *(Not checked yet: #150.)*
- **There is no green.** OK is a solid chip with a word ("On", "Up", "Live"). *(Not checked yet: #150.)*
- **Red only for failures and destructive actions**, as a fill with navy text; never as text or a lone border on paper.
- **Status always has a word and a shape:** Down a square, danger a triangle, Cached a dashed border with stacked discs, Stale a dotted outline.
- **Display faces only at 40px and up** (the Sixtyfour readout may go to 20px static). No misregistration ghost under 40px or on faces with their own shadow. Banned fonts and patterns are listed in `DESIGN.md` 2.6 and 11.
- **Contrast pairs** in `DESIGN.md` 2.3 are gated by `npm run contrast -w @datacrusade1999/riso-tape` (see `tokens.md`); a banned pair in that table stays banned.
- **Motion:** every animation has a reduced-motion form; the reels loader is the one rotating loader allowed.
- **Layout** follows `DESIGN.md` 2.10: use the width, no empty space, track minimums, `flex-wrap` lists whose last row stretches. Verify at 1120, 1440, 1920 and 390 px.
