---
paths:
  - DESIGN.md
  - design/**
  - "**/*.css"
  - "**/*.html"
  - "**/*.svg"
  - site/**
  - apps/site/**
  - apps/storybook/**
  - packages/core/src/react/**
  - playground/src/**
---

# Visual rules

`DESIGN.md` is the spec; section 11 records decisions and defaults, and STATUS "Decisions made" holds the owner's calls. Check both before any visual change. Owner decisions prevail over any outside roadmap.

There are three themes: **Overprint**, the default (`DESIGN.md` 1 to 12), **Bands**, the loud one (`DESIGN.md` 13, owner 2026-12-12), and **Gazette**, for dense civic data (`DESIGN.md` 14, owner 2026-12-13). Know which theme you are in: the rules marked Overprint below are replaced for Bands by `DESIGN.md` 13.3 and for Gazette by 14.5. Everything on the canvas marked **Picked** is an owner decision.

- **Canvas first.** A new or changed look starts as a board on the design canvas (https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx). The owner gives an opinion there; only then do `DESIGN.md`, the tokens and the code change, and the repo copy in `design/canvas/` is refreshed. Every explored variant that passes the rules ships as an opt-in option, with the owner's pick as the default. *(Not checked.)*
- **Twins only where they differ** (owner, 2026-12-23, #280): a new board is drawn in another theme only when the component ships there and looks different. Otherwise one board stands for every theme, titled "All themes". *(Not checked.)*
- **Overprint: pink never carries readable text** and never carries information alone (2.74:1 on paper). It is a fill, a shadow, a ghost, the current-page underline and a hover underline, always with a second cue. *(Checked in component CSS by `check-css-vars.mjs`, #150.)*
- **Overprint: there is no green.** OK is a solid chip with a word ("On", "Up", "Live"). *(Checked for Overprint tokens by `check-css-vars.mjs`, #150; it skips `--rt-band-*`, `--rt-gazette-*`, `--rt-data-*` and the Bands and Gazette theme blocks.)*
- **Bands: teal is OK and coral is failure**, each a fill with a navy word and a shape. Coral and teal also appear as bands, stripes and shadow layers, which carry no meaning. Only navy and Nile blue are text colours on paper; any other colour carries text only as a checked fill pair (`DESIGN.md` 13.1). *(Token pairs gated by the contrast check, #192; component CSS not checked yet.)*
- **Dark forms:** Overprint on Night stock (`DESIGN.md` 2.2), Bands on Aurora night (13.6; there gold and pale lilac also carry words), Gazette on banknote emerald (14.10; data in the eight inks stays on a light sheet). In all three, Delete is an outline and a shadow never has its fill's colour. *(Pairs gated by the contrast check; every story swept by `playwright/dark.spec.ts`.)*
- **Bands shadows stack at most two layers** (panels bubblegum then ultraviolet, calls to action coral then teal); still hard, never blurred.
- **Gazette: data inks are for data.** The eight inks (a layer shared by every theme, `DESIGN.md` 14.3) never carry text or status; values and labels stay carbon, or the label ink on a fill. Every series has a word (legend or direct label), and every filled shape gets a paper outline, a label or a table row. Charts that are not about groups use press blue and graphite. *(Not checked yet; planned in #257.)*
- **Gazette chrome:** carbon text, press-blue links (always underlined, never a data colour), the red fill with a carbon word and a triangle for failures, pink never as text or a data mark. Data (tables, maps, charts) is flat and framed; only what you press or what floats casts the 4px hard shadow, carbon by default and press blue under the carbon primary button. *(Checked in the Storybook story checks by `playwright/gazette.spec.ts`, #265: every story under Gazette with axe contrast on, no Overprint ink or stray pink painted by a riso-tape part, and the main G5 rules by computed style.)*
- **Overprint: red only for failures and destructive actions**, as a fill with navy text; never as text or a lone border on paper. The two opt-in red backgrounds (Oxblood ink, Lacquer vermilion) are the owner's exception (2026-12-23, #375).
- **Every theme: status always has a word and a shape:** Down a square, danger a triangle, Cached a dashed border with stacked discs, Stale a dotted outline.
- **Display faces only at 40px and up** (the Sixtyfour readout may go to 20px static; some faces start higher, such as Tilt Prism at 56px: `DESIGN.md` 2.6). No misregistration ghost under 40px or on faces with their own shadow. Banned fonts and patterns are listed in `DESIGN.md` 2.6 and 11.
- **Contrast pairs** in `DESIGN.md` 2.3 are gated by `npm run contrast -w @datacrusade1999/riso-tape` (see `tokens.md`); a banned pair in that table stays banned.
- **Gradients:** no gradient washes, except the sanctioned finishes: Overprint's holo foil and duo prism on named parts (`DESIGN.md` 2.12), Bands' grounds behind paper panels (13.2), and Gazette's split fountain on grounds only, never on data marks (14.2). No text on a band stripe.
- **Banned in every theme:** hairline rows under a masthead rule (Gazette keeps 2px dotted rows), emoji, middle-dot meta strings, tracked all-caps labels, blur and glow, a near-black ground with one accent.
- **Public canvas:** boards are copied into this public repo, so they carry no personal names, domains, emails or initials; use "Your Name" and `example.com`. Gazette's boards G1 and G5 to G9 are copied as they are, real election results included (owner, 2026-12-23, #274). The data-site (D) and research (E) boards and Gazette's experiments (G2 to G4, G10) stay on the private canvas. Stories, the site and the playground keep made-up data.
- **Motion:** every animation has a reduced-motion form; the reels loader is the one rotating loader allowed. Gazette charts may build once on first view and tween on a change of data (`DESIGN.md` 14.6); nothing else animates on scroll.
- **Layout** follows `DESIGN.md` 2.10: use the width, no empty space, track minimums, `flex-wrap` lists whose last row stretches. Verify at 1120, 1440, 1920 and 390 px.
