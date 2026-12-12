---
paths:
  - DESIGN.md
  - design/**
  - "**/*.css"
  - "**/*.html"
  - "**/*.svg"
  - site/**
  - apps/storybook/**
  - packages/core/src/react/**
  - playground/src/**
---

# Visual rules

`DESIGN.md` is the spec; section 11 records decisions and defaults, and STATUS "Decisions made" holds the owner's calls. Check both before any visual change. Owner decisions prevail over any outside roadmap.

There are two themes (owner, 2026-12-12): **Overprint**, the default (`DESIGN.md` 1 to 12), and **Bands**, the loud one (`DESIGN.md` 13). Know which theme you are in: the rules marked Overprint below are replaced for Bands by `DESIGN.md` 13.3. Everything on the canvas marked **Picked** is an owner decision.

- **Canvas first.** A new or changed look starts as a board on the design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx). The owner gives an opinion there; only then do `DESIGN.md`, the tokens and the code change, and the repo copy in `design/canvas/` is refreshed. Every explored variant that passes the rules ships as an opt-in option, with the owner's pick as the default. *(Not checked.)*
- **Overprint: pink never carries readable text** and never carries information alone (2.74:1 on paper). It is a fill, a shadow, a ghost, the current-page underline and a hover underline, always with a second cue. *(Checked in component CSS by `check-css-vars.mjs`, #150.)*
- **Overprint: there is no green.** OK is a solid chip with a word ("On", "Up", "Live"). *(Checked for Overprint tokens by `check-css-vars.mjs`, #150; it skips `--rt-band-*` and the `[data-theme="bands"]` block, #192.)*
- **Bands: teal is OK and coral is failure**, each a fill with a navy word and a shape. Coral and teal also appear as bands, stripes and shadow layers, which carry no meaning. Only navy and Nile blue are text colours on paper; any other colour carries text only as a checked fill pair (`DESIGN.md` 13.1). *(Token pairs gated by the contrast check, #192; component CSS not checked yet.)*
- **Bands shadows stack at most two layers** (panels bubblegum then ultraviolet, calls to action coral then teal); still hard, never blurred.
- **Overprint: red only for failures and destructive actions**, as a fill with navy text; never as text or a lone border on paper.
- **Both themes: status always has a word and a shape:** Down a square, danger a triangle, Cached a dashed border with stacked discs, Stale a dotted outline.
- **Display faces only at 40px and up** (the Sixtyfour readout may go to 20px static). No misregistration ghost under 40px or on faces with their own shadow. Banned fonts and patterns are listed in `DESIGN.md` 2.6 and 11.
- **Contrast pairs** in `DESIGN.md` 2.3 are gated by `npm run contrast -w @datacrusade1999/riso-tape` (see `tokens.md`); a banned pair in that table stays banned.
- **Gradients:** no gradient washes, except the sanctioned finishes: Overprint's holo foil and duo prism on named parts (`DESIGN.md` 2.12), and Bands' grounds behind paper panels (13.2). No text on a band stripe.
- **Banned in both themes:** emoji, middle-dot meta strings, tracked all-caps labels, blur and glow, a near-black ground with one accent.
- **Public canvas:** boards are copied into this public repo, so they carry no personal names, domains, emails or initials; use "Your Name" and `example.com`.
- **Motion:** every animation has a reduced-motion form; the reels loader is the one rotating loader allowed.
- **Layout** follows `DESIGN.md` 2.10: use the width, no empty space, track minimums, `flex-wrap` lists whose last row stretches. Verify at 1120, 1440, 1920 and 390 px.
