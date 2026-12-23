# riso-tape design system

Status: the specification of what ships. The code is in `packages/core`, published on npm as `@datacrusade1999/riso-tape`, and the tokens are in `tokens/tokens.json`.

riso-tape has three themes. **Overprint** (owner, 2026-12-12; called Riso on the canvas until it was renamed the same day, to keep it apart from the package name), the original, is what sections 1 to 12 describe. **Bands**, a louder five-colour theme (2026-12-12), is section 13. **Gazette**, a theme for dense civic data with eight shared data inks (2026-12-13), is section 14. Sections 13 and 14 each list every place their theme departs from the Overprint rules. Type, spacing, layout, motion, accessibility and the component inventory are shared. The Overprint theme is not the same thing as the `overprint` ground (2.11) or the `overprint.*` inks (2.1): those are parts of it. Where a rule below says "Overprint", Bands follows section 13 and Gazette section 14 instead.

Source of truth for the look is the canvas boards: B6 cassette, B4 components, B5L live DNS, B2 tracklist, B1 liner, B3 inks, B7 type lab. Where two drafts disagreed, the value that appears on a board won. Section 12 lists every resolved conflict.

Provenance. A value is one of three kinds:

- Board: drawn on a board (inks, desktop type scale, the 4px, 6px and 2px shadow and lift values, 110ms and 80ms transitions, chip, tool card, field, toast, command bar, table, chart, log, heartbeat, J-card, cassette geometry and its angles, B7 face sizes and axes, and from 2026-12-09 the ghost, danger and quiet danger buttons, the button loading looks, the Stale and Cached badges and the red Down status on B10 to B12, and from 2026-12-22 the dark theme on N1 to N5).
- Derived: computed from board values (contrast ratios, the overprint, the Night palette, the misregistration ratio).
- Proposed: a design decision with no board. This covers the whole mobile column (type, layout, bottom bar, sheets, command sheet, phone tables, charts and logs), typed confirm, tooltip, the Paused, Down and Stale heartbeat forms, the tracklist name size inside a grid cell and the cassette scale range above 900px, per-face display minimums other than Grenze Gotisch 40, Jacquard 48, Rubik Distressed 40 and the Sixtyfour readout, the 3D rendering rules, budgets and gate, the spacing steps outside 4 to 64, and the whole fluid layout system (section 2.10: page margin, content ceiling, 12-column grid, breakpoints 1440, 1680 and 1920, the 68ch measure, per-page compositions, track minimums, gaps and section gaps). The owner's direction behind section 2.10 (use the width of the screen, no empty space, keep margin and padding) is decided; the numbers are not drawn on any board. The 3D budgets have been measured since (4.1).

Proposed values shipped as defaults. Changing one starts on a board, like any other visual change.

## 1. Purpose and principles

riso-tape is the visual and interaction system behind ashutosh-pandey.com, built to be reused by other projects. It looks like a two-colour risograph print on tape-label stock: blue and fluorescent pink ink on cool paper, dither dots, hard offset shadows, slightly misregistered type.

These principles are Overprint's. Bands keeps 3 and 5 to 7, the word-and-shape status rule, hard offset shadows and no blur, and replaces the rest as section 13 sets out.

1. Two inks and one text ink. Blue `#0078BF` and pink `#FF48B0` print on paper `#F1F2EE`. Navy `#1D2340` and deep blue `#00558A` carry text.
2. Pink never carries readable text and never carries information alone. It is 2.74:1 on paper. It is a fill, a shadow, a ghost, the current-page underline and a hover underline, always with a second cue (shape, word, weight or navy border).
3. Overprint is a real operation: `mix-blend-mode: multiply` in light, `screen` in dark.
4. Hard offset shadows, 2px borders, 6px radius. No blur. No gradient washes. Dither dots are drawn with radial gradients and are not washes.
5. Desktop and mobile share tokens. They differ in density, target size, layout and what may move or render in 3D.
6. Dashboards feel live: streaming rows, ticking counters, a heartbeat. Every moving thing has a reduced-motion state.
7. Radix primitives supply behaviour and ARIA. Visuals are ours. WCAG 2.2 AA is the floor.

## 2. Foundations

### 2.1 Colour

| Token | Hex | Role |
|---|---|---|
| `ink.blue` | `#0078BF` | Rules, fills, shadows, display type at 24px and up |
| `ink.pink` | `#FF48B0` | Fills, ghosts, shadows, hover underline. Never text |
| `ink.pink-tint` | `#FF8FCC` | Selected row, navy text on it |
| `ink.navy` | `#1D2340` | Body text, borders, primary fills |
| `ink.deep` | `#00558A` | Links, secondary text, outlined chips |
| `ink.red` | `#F56A76` | Failures (Down, Stale banner, errors) and destructive actions. Fill with navy text only |
| `ink.dim` | `#5A6075` | Disabled and placeholder only |
| `ink.sky` | `#91C1DB` | Dark theme text, links, outlines; in light, the sky ground and links on the overprint ground. Blue mixed 60% toward paper |
| `ink.sky-mid` | `#78B5D6` | Dark theme dotted rules and chart axes. Blue mixed 50% toward paper |
| `paper.base` | `#F1F2EE` | Page and card ground, text on dark fills |
| `paper.sunk` | `#E6E8E2` | Inset paper, error row, row hover |
| `paper.wash-blue` | `#CDDFE5` | Blue wash ground: blue at 15% multiplied over paper (2.11) |
| `paper.wash-pink` | `#F1DDE5` | Pink wash ground: pink at 12% multiplied over paper (2.11) |
| `overprint.light` | `#002284` | `multiply(blue, pink)`. Text on it is paper |
| `overprint.dark` | `#FF9EEB` | `screen(blue, pink)`. Text on it is navy |

Semantic roles (light / dark):

| Role | Light | Dark |
|---|---|---|
| `surface.page` | paper | night ground `#0C2269` |
| `surface.raised` | paper | night raised `#0A337A` |
| `surface.sunk` | paper sunk | night sunk `#142254` |
| `text.primary` | navy | paper |
| `text.secondary` | deep | sky `#91C1DB` |
| `text.disabled` | dim | night dim `#8A94B2` |
| `link` / hover | deep / navy | sky / paper |
| `border.strong` | navy | paper |
| `rule` (3px header, footer, thead) | blue | blue |
| `row` (2px dotted separators) | blue | sky-mid |
| `fill.primary` / text on it | navy / paper | paper / navy |
| `shadow.primary` | blue | pink |
| `shadow.secondary` | navy | sky |
| `focus.ring` | navy | paper |
| `selected.row` | pink-tint, navy text, 6px left bar in navy (paper in dark) | same |

In Overprint there is no green. OK is a solid chip with the word ("On", "Up", "Live"). Bands uses neon teal for OK (13.3). Status always has a word and a shape: Down has a square, danger a triangle, Cached a dashed border, Stale a dotted outline.

### 2.2 Dark theme (Night stock)

This is Overprint's. Bands and Gazette have dark forms of their own (13.6, 14.10), asked for with `data-scheme="dark"` beside their `data-theme`.

Light is canonical. Dark is Overprint printed on a deep overprint blue: `data-theme="dark"` on `<html>` or on any section, and `data-theme="light"` gives a section of a dark page the light inks back (owner, 2026-12-22, boards N1 to N5). It never turns on by itself; a site that wants to follow the device sets the attribute from a script (`docs/tokens.md`). It is not near-black with one accent. The ground is the blue-times-pink overprint pulled 40% toward navy, a saturated deep blue. Pink is the shadow, ghost and live colour; sky (blue lifted toward paper) replaces deep blue for links. Derivations are in `tokens.json` descriptions so the palette can be regenerated.

What changes besides the roles:

- **Overprint** switches to `screen`: a chart's second ink and the blocked mark print as light pink on blue. The tracklist's hover bar is flat pink at the same strength, under paper words.
- **Blue** is 3.06:1 on the ground and 2.51 on a panel, so dots, dotted rules and thin frames turn sky or sky-mid. Blue stays for chart bars and progress, which sit on sunk (3.20:1), and for shadows beside a paper edge.
- **Sunk wells:** fields, charts, logs, progress tracks and disabled parts sit on `surface.sunk`, where dim words reach 4.5:1.
- **Panels** are the raised sheet with a paper border and the pink shadow; `shadow="single"` is the sky one. A panel resets its ground inks to the dark ones, as it resets them to paper in light.
- **Deploy** (the deep button) is sky with navy words, a paper edge and a blue shadow. A sky shadow would merge with its fill.
- **Destructive** is an outline: the raised fill, paper words, a red edge and shadow, and quiet danger's red square. Quiet danger keeps the paper edge and sky shadow.
- **Error block:** framed in 2px paper, as sunk melts into the page; the pink bar stays.
- **Cassette:** the same pink shell; `variant="alt"` is a night shell edged in paper with pink tape.

**Other backgrounds (opt-in, boards N3 and N10).** `data-rt-night` beside `data-theme="dark"` changes the three paper colours and nothing else; the inks stay. Black card and Charcoal pass section 8's ban because both inks stay in play. Orchid ink and Lacquer vermilion sit near the pink and red inks, so on them a shadow or a Delete edge stands out less by hue; the measured contrast still holds.

| `data-rt-night` | Page | Panel | Well | paper on panel | sky on panel | night dim on page | blue on well | pink on panel | red on panel |
|---|---|---|---|---|---|---|---|---|---|
| `navy-ink` | `#161B31` | `#212845` | `#0F1323` | 12.84 | 7.46 | 5.63 | 3.90 | 4.68 | 4.96 |
| `black-card` | `#0F1116` | `#1A1D25` | `#090A0E` | 14.98 | 8.71 | 6.26 | 4.18 | 5.46 | 5.78 |
| `charcoal` | `#1C1B1D` | `#29272A` | `#131214` | 13.17 | 7.66 | 5.69 | 3.95 | 4.80 | 5.08 |
| `deep-blue` | `#062438` | `#0B334D` | `#04192A` | 11.71 | 6.81 | 5.28 | 3.77 | 4.27 | 4.52 |
| `plum` | `#25142C` | `#351E3F` | `#1A0D20` | 13.26 | 7.70 | 5.73 | 3.96 | 4.83 | 5.11 |
| `electric-ultramarine` | `#040B7A` | `#071297` | `#020654` | 12.11 | 7.04 | 5.22 | 3.84 | 4.41 | 4.67 |
| `orchid-ink` | `#42054F` | `#50085F` | `#2B0333` | 12.12 | 7.04 | 5.09 | 3.81 | 4.42 | 4.68 |
| `royal-violet` | `#27154D` | `#351E66` | `#1B0E36` | 12.21 | 7.10 | 5.35 | 3.82 | 4.45 | 4.71 |
| `burnt-umber` | `#2E1E16` | `#3D281D` | `#1F140E` | 12.29 | 7.14 | 5.30 | 3.81 | 4.48 | 4.74 |
| `oxblood-ink` | `#36101B` | `#4A1726` | `#240A12` | 12.95 | 7.53 | 5.58 | 3.94 | 4.72 | 5.00 |
| `lacquer-vermilion` | `#4A0806` | `#5C0B08` | `#300403` | 12.40 | 7.21 | 5.24 | 3.88 | 4.52 | 4.78 |

**Other button looks (opt-in, boards N4 and N5)**, for the whole page or section, on the same element: `data-rt-night-deep="deep"` (the light theme's deep fill, paper words, a sky edge and shadow) or `"sky"` (the default without its paper edge); `data-rt-night-danger="red"` (a dark red fill `#9C2138`, paper words 6.95:1, a red edge and shadow) or `"coral"` (a red fill, navy words, a paper shadow). Neither filled look draws the red square.

### 2.3 Contrast (checked, WCAG 2.x luminance formula)

Text needs 4.5:1, or 3:1 at 24px and up (18.67px at weight 700). Non-text needs 3:1.

| Pair | Ratio | Verdict |
|---|---|---|
| navy on paper | 13.66 | All text |
| deep on paper | 7.00 | Links, helper text |
| dim on paper | 5.55 | Disabled, placeholder |
| paper on navy, paper on deep | 13.66, 7.00 | Buttons, toasts, chips |
| paper on overprint | 11.96 | Text on overprint |
| navy on pink | 4.98 | Text on pink fills (not the Down chip) |
| navy on pink-tint | 7.36 | Selected row |
| navy on red | 5.27 | Down chip, danger fill, error fill |
| navy on paper sunk | 12.44 | Inset |
| paper on blue, blue on paper | 4.21 | Large text only (24px, or 18.67px at 700+), non-text OK |
| navy on blue | 3.25 | Non-text only |
| pink on paper | 2.74 | Banned as text and as sole indicator |
| red on paper | 2.59 | Banned as text or lone border |
| deep on blue | 1.66 | Banned |
| deep on pink-tint | 3.77 | Large only, avoid |
| navy on blue wash, deep on blue wash | 11.18, 5.73 | Text and links on the blue wash ground |
| blue on blue wash | 3.44 | Shadows and rules there, non-text |
| navy on pink wash, deep on pink wash | 11.86, 6.08 | Text and links on the pink wash ground |
| blue on pink wash | 3.65 | Shadows and rules there, non-text |
| navy on sky ground | 7.94 | Text and links on the sky ground |
| deep on sky ground | 4.07 | Banned: links on sky are navy |
| sky on overprint | 6.95 | Links on the overprint ground |
| pink on overprint | 4.36 | Shadows on the overprint ground, non-text |
| navy on overprint | 1.14 | Banned |
| navy on blue screen, deep on blue screen | 10.52, 5.39 | Text and links on the fine blue screen (dots at 0.2) |
| navy on pink screen, deep on pink screen | 10.94, 5.61 | Text and links on the pink screen (dots at 0.2) |

Dark: paper on ground 12.89, sky on ground 7.49, sky on raised 6.14, navy on paper 13.66, navy on pink 4.98, navy on sky 7.94, navy on screened overprint 8.30. Paper on raised 10.57, paper on sunk 13.47, sky on sunk 7.83, ground on paper 12.89 (the OK chip). Night dim on ground 4.80, on sunk 5.02, on raised 3.94. Placeholders and disabled text therefore sit on ground or sunk only; a field on a raised surface gets a sunk fill. Banned in dark: blue on raised (2.51), deep on ground (1.84), navy on ground (1.06). Pink on ground is 4.70 and on raised 3.85, non-text only. Also non-text: blue on sunk 3.20 (chart bars), screened overprint on sunk 8.18, sky-mid on raised 5.31, red on ground 4.97, red on raised 4.08. A dark tracklist row prints its pink bar flat, so paper on it is 7.04 under the pointer and 5.40 pressed (6.50 and 5.15 on a panel). A tracklist row under hover or press (pink bar at 0.45 or 0.6 over paper) gives navy 8.00 and 6.70 but deep 4.10 and 3.43, so text on a row is navy, never deep.

### 2.4 Dither and halftone

A dither is `radial-gradient(<ink> r1, transparent r2)` on a square pitch. A second ink sits at half-pitch offset on both axes.

| Token | Pitch | Dot / edge | Use |
|---|---|---|---|
| `dither.micro` | 4px | 1.2 / 1.6 | Cassette tape strip |
| `dither.fine` | 5px | 1.0 / 1.4 | Progress fills, footer bar |
| `dither.base` | 6px | 1.3 / 1.7 | Default: hero ground, empty states, skeleton |
| `dither.medium` | 7px | 1.6 / 2.0 | Large overprint discs |
| `dither.coarse` | 8px | 2.0 / 2.5 | Pink dots in two-ink thumbnails (blue 1.4 / 1.8 at +4,+4) |
| `dither.sparse` | 9px | 1.0 / 1.4 | Faint bands |

Dot and edge radii above are the ones drawn on the boards (B6, B5L, B4). Strength is the dot alpha: `light` 0.20, `mid` 0.35, `deep` 0.55, `ghost` 0.45. Text sits on dither only at `light` or lighter (paper on blue plus light dither measures 5.34:1 at a dot centre). Check any new combination before using it under text.

The 3D shader uses the same tokens: halftone cell 6 CSS px times device pixel ratio, palette `[paper, blue, pink, navy]` in light and `[night ground, sky, pink, paper]` in dark.

### 2.5 Misregistration

A second ink printed as an `aria-hidden` duplicate behind the real glyphs, offset down and right only. Pink is the back layer, blue is on top with multiply.

| Token | x, y | Used on |
|---|---|---|
| `misreg.xs` | 2px, 1px | Small badges (proposed, no board) |
| `misreg.sm` | 3px, 2px | Names at 40 to 48px |
| `misreg.md` | 4px, 3px | Letter badges, cassette label |
| `misreg.lg` | 6px, 4px | Names at 76 to 100px |
| `misreg.xl` | 7px, 5px | Hero at 112px (B6) and the J-card name at 76px (B1) |
| `misreg.shape` | 4px, 2px | Overprinted discs and bars |

Ratio for other sizes: 0.062em by 0.045em, derived from 7 by 5 at 112px and 6 by 4 at 92px. No ghost below 40px text and none on faces that carry their own shadow (Bungee Shade, Tilt Prism). The ghost never takes focus and is not read. It is static, so reduced motion changes nothing.

**The Title component (owner, 2026-12-22, board B26; #313).** A heading of 40px or more with its second ink. The default in every theme is look A, `print`: the text ink over pink in Overprint, over bubblegum in Bands, and one ink in blackletter (Grenze Gotisch) in Gazette. Two more looks ship as opt-ins: `bright` puts the theme's own colour on top (blue; ultraviolet in Bands; the condensed face in Gazette) and `layered` prints two inks behind (blue then pink; gold then coral in Bands; the one pink in Gazette). The ghost follows the ground: multiply on light grounds, screen on dark ones. After dark the bright ink is sky, or lilac in Bands, whose ghost is ultraviolet. Forced colours drop the ghost.

### 2.6 Type

Bricolage Grotesque is the text and UI face on every page. Mono is the system stack (`ui-monospace, "Cascadia Mono", Consolas, monospace`) for hostnames and code. Bricolage fallback is `'Trebuchet MS', sans-serif`. No letter-spacing on any role. No all-caps styling.

| Role | Face | Notes |
|---|---|---|
| Text | Bricolage 400, 700 for emphasis | Opsz follows font size |
| UI | Bricolage 700, 800 for primary actions | Buttons, labels, chips, nav |
| Heading | Bricolage 800, wdth 75 from 32px up, 100 below | Condensed, heavy |
| Data, inline | Bricolage tabular figures | Dates, counts, table cells, KPI tiles |
| Data, readout | Sixtyfour | Big numerals and machine readouts only |
| Identity | One display face per project | Name and hero |
| Expressive | One display face per page | Section titles on pages that opt in |
| Code | System mono | |

Axes: Bricolage `opsz 12..96, wdth 75..100, wght 400..800`. Sixtyfour static readout `BLED 20, SCAN 0`; animated identity `BLED 50 + 50 sin(t/9)`, `SCAN 30 + 40 sin(t/14)` in 120ms steps, desktop only. Climate Crisis `YEAR` 1979 (solid) to 2050 (melted, decorative). Tilt Warp `XROT -18, YROT 12`, or 0, 0 for the plain cut. Grenze Gotisch weight 800, line height 0.95 (B6).

Display faces by role (the "mixed" decision). The face follows the use case. Minimums for Grenze Gotisch, Jacquard 24, Rubik Distressed and Sixtyfour come from B7 and B6; the others from board B31 (owner, 2026-12-23, #104). Each is a token, `display-face.<face>`:

| Context | Face | Minimum |
|---|---|---|
| Identity, name and hero (site default) | Grenze Gotisch 800 | 40px |
| Readouts, counters, DNS and pipeline numerals | Sixtyfour | 20px static, 40px animated |
| Cassette side labels, stamps | Shrikhand | 40px |
| Pixel textures: 3D labels, canvas textures, dither-heavy hero | Jacquard 24 | 48px, ghost only from 64px |
| Archive, changelog, release-note titles | Rubik Distressed | 40px |
| Tool voice: audio tools, playful pages | Tilt Warp | 40px |
| 3D extruded titles | Tilt Prism | 56px |
| Friendly success, onboarding, empty state | Danfo | 44px |
| Wayfinding signs, "You are here" | Bungee Shade | 40px |
| 404, offline, stale, error splash | Climate Crisis at YEAR 2050 | 56px; the solid 1979 cut 40px |
| Burst stamp ("New"), decorative | Kablammo | 56px |
| Seasonal opt-in theme only | Rubik Wet Paint | 56px |

Rules for display faces:

1. Only for the identity mark, hero lockups, section titles and big numerals. Never for body text, buttons, labels, table cells, form fields or navigation.
2. Never below the face's minimum size. Below it, use Bricolage 800 at wdth 75.
3. One display face per page, plus Sixtyfour when the page has readouts. A third face is a defect. The one exception is the Type guide in the site's docs (`/docs/type/`), which shows every face so people can choose.
4. The real text is in the DOM in the display face. The ghost is `aria-hidden`.
5. Sentences in a display face are titles of at most 6 words.
6. Wet Paint, Kablammo and Climate Crisis 2050 always have a plain readable alternative beside them, and are off on the phone tier (Climate Crisis may appear at YEAR 1979 only). B7 rule 1 sets 40px as the floor for every display face except the Sixtyfour readout, which is why the solid Climate Crisis is 40 and not the 24 to 28px of the B6 previews. The melted cut and Tilt Prism are drawn in hairlines that break up below 56px (B31).
7. Moving type (Sixtyfour scan and bleed) stops under reduced motion and shows one frozen frame. It is static on the phone tier.
8. Load only the axes and faces in use, self-hosted, `font-display: swap`. Check glyph coverage for every string (name letters, digits, colon, percent sign) before shipping a face.

Type scale. Desktop is 900px and up. The desktop column is on board B4. The mobile column is proposed.

| Style | Desktop size / line | Mobile size / line | Notes |
|---|---|---|---|
| `display` | 96 / 0.86 | 52 / 0.9 | Bricolage 800 wdth 75 opsz 96. Fluid `clamp(52px, 8vw, 112px)`. Landing name `clamp(52px, 10vw, 150px)` |
| `h1` | 56 / 1.0 | 40 / 1.0 | wdth 75 |
| `h2` | 44 / 1.05 | 32 / 1.1 | wdth 75 |
| `h3` | 26 / 1.15 | 24 / 1.2 | wdth 100 |
| `title` | 24 / 1.2 | 22 / 1.2 | Card and list titles |
| `lead` | 24 / 1.2 | 24 / 1.2 | Weight 700. Hero role line `clamp(24px, 3vw, 36px)` |
| `body` | 18 / 1.55 | 18 / 1.55 | Never below 16 on any tier |
| `ui` | 18 / 1.2 | 18 / 1.2 | Weight 700 |
| `small` | 16 / 1.5 | 16 / 1.5 | |
| `caption` | 14 / 1.4 | 14 / 1.4 | Chips and timestamps only |
| `kpi` | 32 / 1.0 | 28 / 1.0 | wdth 75, tabular |
| `data-md` / `lg` / `xl` | 24, 30, 56 | 20, 26, 40 | Sixtyfour. Mobile is static |
| `code` | 16 / 1.4 | 16 / 1.4 | Mobile wraps with `overflow-wrap: anywhere` |

Line height 0.86 to 0.9 is only for display text of two lines or fewer. A heading that can wrap to three lines uses 1.05 or more.

### 2.7 Spacing, layout, radii, borders

Spacing scale (px): board steps 4, 8, 12, 16, 24, 32, 48, 64. Added because layouts use them: 0, 2, 20 (header padding), 40, 56 (section gaps), 72 (page bottom).

| Token | Desktop | Mobile |
|---|---|---|
| page margin | `clamp(16px, 3.5vw, 64px)` (proposed) | 16px |
| content ceiling | 2200px, centred, ultra-wide only (proposed) | none |
| grid | 12 columns from 900px, gaps 16 to 32px (section 2.10) | single column |
| section gap | 56px, 64px from 1440px, 72px from 1680px (proposed above 56) | 40px |
| page bottom padding | 72px | 72px plus bottom bar |
| target min | 44px | 48px |
| target gap | 8px | 12px (8px floor) |
| list row | 48px | 56px |
| bottom bar | not shown | 64px plus `env(safe-area-inset-bottom)` |

Radii: `xs` 2 (chart bars), `sm` 4 (option rows), `md` 6 (buttons, inputs, cards, chips, panels, tables), `lg` 10 (cassette window insets), `xl` 16 (cassette body), `pill` 999, `round` 50%.

Borders: `thin` 2px solid navy (controls, cards); `strong` 3px navy (framed panels, field in error); `rule` 3px blue (under header, above footer, under table head); `row` 2px dotted blue; `divider` 2px dashed navy; `disabled` 2px dashed dim, no shadow; `outline` 2px deep (outlined chips). Link underline is 3px at 4px offset (6px in nav) in deep. The current nav item is weight 800, navy, with a 5px pink underline and `aria-current="page"`.

Focus ring: 3px solid, navy (paper in dark), offset 3px inline, 4px on buttons, 2px on fields. One colour on every control. It is never removed and never replaced by the shadow alone.

### 2.8 Hard offset shadows

| State | Transform | Shadow | Duration |
|---|---|---|---|
| Rest | none | `4px 4px 0` | |
| Hover | `translate(-2px, -2px)` | `6px 6px 0` | 110ms ease |
| Press | `translate(4px, 4px)` | `0 0 0` | 80ms ease |
| Focus-visible | rest plus ring | | instant |
| Disabled | none | none, dashed border | |

Panel shadow `5px 5px 0`. Overlay (dialog, command bar) `8px 8px 0 blue`. Toast working `4px 4px 0 blue`, toast done `4px 4px 0 pink`. Colour by role: primary blue, secondary navy, pink on navy surfaces and letter badges. The offsets are the same on desktop and mobile. Under reduced motion `transition: none`; the state change is instant and the offsets stay.

### 2.9 z-layers

canvas -1, base 0, raised 1, sticky 10, bottom bar 20, popover 30, scrim 40, dialog and command bar 50, toast 60, tooltip 70, skip link 100.

### 2.10 Layout (proposed, owner direction 2026-12-07)

Owner direction: use the real estate the screen offers, leave no empty space, use the width as far as possible, keep margin and padding, do not trade away quality. The earlier 1280px container left about 45% of a 1440px screen empty beside a 760px tool list. Everything in this section is proposed. Phones (600px and below) keep the single-column rules elsewhere in this document and are unchanged.

**Page frame.** Pages span the viewport minus a fluid page margin, `clamp(16px, 3.5vw, 64px)` (32px at 900, 50px at 1440, the 64px cap from 1829). There is no fixed container. A ceiling applies only to ultra-wide screens: the content box is at most 2200px, centred, which first binds at a 2328px viewport. Past it the page ground, paper texture and dither continue to the viewport edges, and the header rule and footer rule run full width. Header and footer content align to the same content box.

**Breakpoints and density.**

| Name | Width | Grid gap | Section gap | Notes |
|---|---|---|---|---|
| `md` | 900 | 16px | 56px | 12 columns start. Comfortable density |
| `lg` | 1120 | 20px | 56px | Side-by-side compositions |
| `xl` | 1280 | 24px | 56px | Roomier gaps. Blog post goes to three columns |
| `2xl` | 1440 | 28px | 64px | |
| `3xl` | 1680 | 32px | 72px | |
| `4xl` | 1920 | 32px | 72px | Page margin is at its cap from 1829 |

Gaps and section gaps grow with width. Vertical rhythm inside a group does not change. Type does not stretch: body, labels and table text keep their sizes at every width. Display type may scale with `vw` up to a cap. The hero name in the split hero is `clamp(48px, 6.5vw, 112px)`; the `display` style (`clamp(52px, 8vw, 112px)`) and the landing name (`clamp(52px, 10vw, 150px)`) keep their own rules and are for pages where the name has the full row. The J-card name keeps `clamp(48px, 5.6vw, 76px)`. A tracklist name sizes to its cell, not the viewport: `clamp(40px, 10cqi, 64px)` with `container-type: inline-size` on the cell, so a name never wraps because the grid got narrower (the 40px floor is the display-face floor in 2.6). A name too long for its row at 40px takes a second line; it never runs past the row (#124).

**Grid.** A fluid 12-column grid from `md`, with named spans: `full` 12, `wide` 8, `main` 7, `side` 5, `rail` 4, `third` 4, `quarter` 3. A cell never goes below its track minimum (`layout.track-min`): counter 200px, card 340px, panel 360px, tool row 400px, log 440px, chart 480px, table 480px. A panel is never narrower than its content needs; if the grid cannot give it that, it takes the full row instead of shrinking. The real components hold at these widths with nothing cut off: ToolCard keeps its one-line description down to 340px, LiveLog and LiveChart hold well under theirs, and DataTable scrolls inside its own box (#124). Lists of equal items use `flex-wrap` with `flex: 1 1 <track-min>`, so the last row stretches and no row ends in a hole. `repeat(auto-fit, minmax(<track-min>, 1fr))` is not used for these lists, because it keeps a short last row at track width and leaves a gap; it is used only where the item count is fixed and known to fill the row. A card that ends up spanning two or more tracks (a stretched last card, a featured card) switches to its horizontal form, image beside text, so it never shows a wide, mostly empty body.

**Prose.** The reading measure is 60 to 68ch, a column inside a wider grid, never the page width. `ch` is the width of a zero, which is wider than an average letter, so 68ch is about 75 characters a line; this is the ceiling. At `lg` and up the space beside prose holds a related column: tool status, table of contents, margin notes, a live widget or the cassette. Prose never sits alone in a row at `lg` and up.

**Page types.** Column counts below are for a viewport with no scrollbar. The widths were measured in Storybook's Layout/Compositions at every breakpoint and at 2328px (#124, 2026-12-23).

| Page | md (900 to 1119) | lg and up |
|---|---|---|
| Home | Hero stacks: cassette over text. Tools in 2 columns (400px). Writing over the live panel | `lg`: hero cassette 6, text 6; writing 6, live panel 6. `xl` and up: cassette 5, text 7 (text holds the intro measure and a tool-status strip); writing 7, live panel 5, equal height. Tools: `flex-wrap` at 400px, 2 columns at 1120 and 1280, 3 at 1440 and 1680, 4 at 1920, 5 at the 2200px ceiling |
| Tool dashboard | Counter strip. Chart over log, each full width (5 columns would give the log 339px, under its 440px minimum). Other panels `flex-wrap` at 360px | Counter strip (flex-wrap, tiles 200px or more and growing). `lg`: chart 6 beside log 6. `xl` and up: chart `main` 7 beside log `side` 5, same height (log 482px at 1280, 542 at 1440, 632 at 1680, 728 at 1920). The chart plot grows to fill the row height (240px minimum, 520px maximum), so the log's 12 fixed rows do not leave a hole under the chart. Remaining panels `flex-wrap` at 360px; a table panel has a 480px basis. Last row stretches |
| Blog index | Cards `flex-wrap` at 340px: 2 columns | 2 columns at 1120, 3 at 1280 and 1440, 4 at 1680 and 1920, 6 at the ceiling. The newest card spans 2 tracks from `xl`; a lone last card stretches to the row in its horizontal form |
| Blog post | Single column, table of contents collapsed above | `lg`: article (8 columns, 688px, capped at 68ch) beside a rail of 4 (contents, notes, related). `xl` and up: contents 3, article 6 (its text capped at 68ch), notes 3: 280, 583 and 280px at 1280, 314, 656 and 314 at 1440, 367, 765 and 367 at 1680, 424, 880 and 424 at 1920. The article is about 58ch at 1280 and reaches 60ch before 1440. The notes column holds margin notes, then figures that overflow from the article, then related posts as `flex-wrap` cards at 340px, so it is never empty on a post with no notes. Figures, code and tables may span the article and the notes column |
| Resume | One column | Sticky rail of 3 (contact, skills, education; 245px at 1120) beside 9 of experience. Experience entries cap at 68ch. From 1440 they run in 2 balanced columns (997px at 1440, 1336 at 1920), 3 at the ceiling |
| Forms and sign-in | One column | Form at most 560px (5 columns, 400px minimum) beside a status column of 7 columns that carries the cassette or tool status, as in the home hero. The pair fills the row |

**Rules against empty space.**

- At `lg` and up, no section's content may occupy less than about 60% of its row unless a reason is stated (a reading measure with a filled side column, a dialog, an empty state). The blog article is 688px of 1042 at 1120 (66%); at 1920 its 68ch of text fills 38% of the row, which passes only because the contents and notes columns are filled.
- A list of equal items is a grid, not a stack.
- Compose side by side before stacking. Stack only when a side-by-side cell would fall under its track minimum.
- Whitespace between groups stays. It is the section gap and it scales with width. Whitespace inside a group, such as a half-empty panel row, does not stay.
- Keep margin and padding. The page margin and the 4 to 64 spacing steps are never removed to gain width.

**3D.** The shared canvas stays one fixed layer. Each `View` slot is a DOM cell in the grid and resizes with it. The hero cassette keeps its 520 by 330 footprint ratio and scales with its column: `clamp(0.85, column width / 520, 1.46)`, so it reaches the 760px `layout.cassette-max` at a 760px column and then stays that size, centred in its column (the ceiling-width column is 898px). The 2D and 3D builds scale the same way, so swapping causes no layout shift. The 3D budgets are set for the 760px maximum, so a wider screen does not raise the render cost. The J-card unfolds by its own container width, not the viewport: at 880px of container or more. The home text column reaches that at 1680 (898px), so below it the J-card shows its stacked form.

### 2.11 Grounds (owner direction 2026-12-08, boards B9a–c)

These are Overprint's grounds. Bands has its own (13.2).

Cool paper is riso-tape's own ground and the default everywhere. Every other ground is an option a site may pick per section; nothing requires them. They come from `css/grounds.css`: put `data-rt-ground="<name>"` on a section and it gets that ground's surface plus the colours for text, links, strong borders and the focus ring, and hard offset shadows sitting directly on it (`--rt-ground-text`, `--rt-ground-link`, `--rt-ground-border`, `--rt-ground-shadow`, and `--rt-ground-blend` for overprints). Cards, fields, chips and labels sitting on a ground carry `data-rt-ground-label`: it gives them a paper surface and resets every role to the paper set, so their own text and links stay navy and deep. Without it they would inherit the ground's inks (sky links on paper, for instance, are 1.72:1). Plain links (an `a` with no class) take the ground's link ink automatically; a link the site styles with its own class sets `color: var(--rt-ground-link)` itself, since a design system cannot tell a site's text-link classes from its button classes.

**Shadows on a ground (owner, 2026-12-22, board B25).** A panel and the inverted code block cast the ground's own shadow ink: blue on paper, `sunk`, the washes and the fine screens, navy on `sky`, `pink`, `blue`, `screen-double` and `screen-coarse`, pink on `overprint`. A tool card and `shadow="single"` keep their navy, which reads on every ground but `overprint`, where they turn pink too. Inside a panel or a label it is paper again.

| Ground | Surface | Text, links | Use and limits |
|---|---|---|---|
| `paper` | paper base | navy, deep | The default |
| `sunk` | paper sunk | navy, deep | Footers and quiet bands |
| `wash-blue` | `#CDDFE5` | navy, deep | Alternate bands, sidebars, code blocks |
| `wash-pink` | `#F1DDE5` | navy, deep | Highlight and what's-new bands |
| `sky` | sky | navy, navy | A loud hero. Deep fails (4.07), so links are navy and always underlined |
| `pink` | pink | navy, navy | Stamp bands and the live strip. Navy is 4.98, so short text only. Pink stays a ground, never a text colour |
| `blue` | blue | paper, paper | Headline bands only: paper is 4.21, so 24px, or 18.67px at 700+. No body copy |
| `overprint` | overprint | paper, sky | Inverse sections and footers. Overprints switch to `screen` |
| `screen-blue` | paper with blue `dither.*.fine` dots at shade light | navy, deep | A quiet textured band. Text sits on it directly |
| `screen-pink` | paper with pink `dither.*.base` dots at shade light | navy, deep | A warmer textured band. Text sits on it directly |
| `screen-double` | paper with solid blue and pink `dither.*.coarse` dots, half a pitch apart, multiplied | on a label | Decorative; text only inside a `data-rt-ground-label` |
| `screen-coarse` | blue with paper `dither.*.coarse` dots knocked out | on a label | The coarse reversed screen: a hero that reads as print. Text only inside a `data-rt-ground-label` |

Night stock is not a ground: it is the dark theme (2.2). The grounds above keep their own paper colours in it, so a section with one of them on a dark page also takes `data-theme="light"`.

**Your own ground.** A site may use any flat colour: set `--rt-ground-surface` on the section and add `data-rt-ground="custom-light"` (paper inks: navy text, deep links, blue shadows) or `data-rt-ground="custom-dark"` (overprint inks: paper text, sky links, pink shadows, `screen`). The site checks its own colour reaches 4.5:1 with that ink set; the contrast gate only covers riso-tape's grounds. No green, even here.

**Section rhythm (B9b).** A page may change ground from section to section, for example: hero on paper, a band of cards on `wash-blue`, a live strip on `pink`, an inverse list on `overprint`, one headline on `blue`, the footer on `sunk`. Rules: the hero and long reading stay on paper; no two neighbouring sections share a non-paper ground; at most one `pink` and one `blue` section per page; a section's ground runs the full width, edge to edge.

### 2.12 Overprint add-ons (owner, 2026-12-12, boards B13 to B15)

Opt-in finishes a site may put on a Overprint page. None is the default, and none carries text on its own: text sits on a paper label or a navy fill on top of it.

- **Holo foil (B14).** A pastel holographic sheen used on real parts: a hero band, a foil-edge card, a sticker, a foil-on-hover button, a J-card spine. Picked: the applied set ("foil on real parts").
- **Duo prism (B15).** Prism shards cut from the two Overprint inks and their tints. Picked: **Shard bands**, the shards laid as diagonal bands. Fine shards, double prism, overprint crystal and night prism stay opt-in. Navy on the lightest shard tints is 8.9 or better; text still sits on a label.
- **Loud grounds (B13).** Glitter, foil and coloured-stock grounds with twinkling specks. An experiment, not part of the system (owner, 2026-12-13, #279).

Foil and prism are the one sanctioned exception to "no gradient washes" in Overprint: they are hard-stop or sheen finishes on named parts, never a page wash behind text. Their sparkle moves only on hover, and not at all under reduced motion.

## 3. Components

One component set with two density profiles. Radix supplies behaviour and ARIA for Dialog, AlertDialog, Select, Checkbox, RadioGroup, Switch, Toast, Tooltip, Toggle, ToggleGroup, Collapsible, Progress and Label. Our code must not strip those attributes. Command lists use `cmdk`.

State key: D default, H hover, F focus-visible, A active, X disabled, L loading, E error, M empty.

Shared rules:

- Hover effects sit inside `@media (hover: hover)`. Touch gets press only, so nothing sticks after a tap.
- Targets: 44px on desktop, 48px on `(pointer: coarse)` or width 600px and below. Small visuals (24px checkbox, 28px chip) get the target from padding or a pseudo-element.
- Status never relies on colour. Every status has a word and a distinct glyph or border style.
- Red is for failures (Down, Stale banner, errors) and destructive actions, always a fill with navy text. Pink is not used for Down.
- Reduced motion: transitions instant, loops stop (reels, dither drift, shimmer), streams keep updating but batch every 5 seconds without slide-in.

### 3.1 Inventory

| Component | Radix primitive | Notes |
|---|---|---|
| Button | `Slot` | `<button>` or `<a>` |
| Link | none | Next `Link` |
| Input, textarea | `Label` | Native element |
| Select | `Select` on desktop, native `<select>` on phone | |
| Checkbox, radio, switch | `Checkbox`, `RadioGroup`, `Switch` | |
| Chip static / filter | none / `Toggle`, `ToggleGroup` | |
| Badge, status | none | `role="status"` only where it changes |
| Tool card, tracklist row | none | Whole item is one link |
| J-card hero, cassette | none | 3D is React Three Fiber |
| Toast | `Toast` | |
| Dialog, confirm | `Dialog`, `AlertDialog` | |
| Command bar, command sheet | `Dialog` plus `cmdk` | |
| Navigation | none | "More" opens a `Dialog` sheet |
| Table | none | Native table |
| Live chart | `Tooltip`; its table is `Disclosure`, or `SegmentedControl` on a switch | |
| Live log | `Toggle` | |
| Counter, heartbeat, page states, skeleton | none | |
| Loading bar | `Progress` | Indeterminate |
| Segmented nav, segmented control | none, `RadioGroup` | One row of two to five segments (14.8) |
| Title | none | The out-of-register heading (2.5) |
| Steps | none | `<ol>`, a heading per step (3.20) |
| Disclosure | none | Native `<details>` (3.21) |
| Menu | none | Native `<details>` with a list of links, radios or buttons (3.22) |
| Code block, copy button | none | `<pre>` in a focusable region; the copy button is a plain `<button>` (3.19) |

### 3.2 Button

Label 18px at 700, optional 20px glyph, padding 0 24px, 2px border, 6px radius, 44px high (48px coarse).

| Variant | Fill | Text | Shadow | Use |
|---|---|---|---|---|
| Primary | navy | paper | 4px blue | The one main action on a screen |
| Secondary | paper | navy | 4px navy | Everything else |
| Deep (B5L) | deep | paper | 4px navy | Pause, Resume and Copy hostname on the live DNS board. Use only where the board does |
| Ghost | transparent | navy | none | Toolbar and inline actions |
| Danger | red | navy | 4px navy | Destructive action, always inside a confirm |
| Quiet danger | paper, 12px red square with navy border | navy | 4px navy | Destructive action in a list row; still opens a confirm |

D as above. H lifts 2px and grows the shadow to 6px (ghost: dotted blue border, no movement; two opt-in ghost hovers also ship: a sunk-paper fill, or a 3px blue underline at 6px offset). Ghost A fills sunk paper. F ring, offset 4px. A translates 4px with no shadow. X is paper fill, dashed dim border, dim text, no shadow; use `aria-disabled` and keep it focusable with a helper line when the user needs the reason. L sets `aria-busy`, locks the width, changes the label to the in-progress verb ("Saving") and slides a 4px ink bar along the bottom edge (35% wide, 1100ms; pink on primary, blue on secondary, navy on danger). Two opt-in looks also ship (board B12, 2026-12-09): stepping squares (three 6px squares after the label fill in over 900ms) and reels (a 14px turning hub before the label, the reel motif from 6; the one rotating loader allowed). Under reduced motion each shows one still frame. E is not a button state: the failure shows as a toast or inline message. On phones a lone action is full width and sits at the bottom of the screen above the bar.

### 3.3 Link

Deep blue, 3px underline, 4px offset. Hover turns the ink navy and the underline pink. No visited colour. External links get a 16px glyph, never an arrow character. Standalone links are 44px (48px coarse) high. A disabled link does not exist: remove it.

### 3.4 Input, textarea

Label above in 18px 700 (never floating), field, helper line (16px deep). Field min height 44px (48 coarse), padding 0 12px, 2px navy border, paper fill, 18px text. Placeholder is dim and never replaces the label. H no change. F is a 3px ring at 2px offset plus `4px 4px` blue shadow. X is dashed dim; `readOnly` keeps a solid border. L shows a 16px dither square at the right edge with `aria-busy`. E is a 3px border, `aria-invalid`, and a message block linked with `aria-describedby`: 6px pink left bar, sunk-paper fill, 18px glyph, 16px navy text that says what to do ("Enter a full address, like name@example.com."). Errors appear on blur or submit, never on first keystroke; focus goes to the first invalid field. On phones set `inputmode`, `autocomplete`, `enterkeyhint`, and `scroll-margin-bottom` equal to bar height plus 16px.

### 3.5 Select, checkbox, radio, switch

Select (board B23, Picked 2026-12-12): the trigger looks like the input with a chevron, 16px 700, placeholder in deep blue; hover adds a `3px 3px` blue shadow. Desktop opens a Radix list under it: paper, 2px navy, `4px 4px` blue shadow, 6px inset, 40px rows, an optional group heading in 14px 700 deep blue, a check on the picked row, a disabled row struck through with "Not available" beside it. The active row (pointer or keys), look B by default: navy fill with paper text, strongest in forced colours and on dim screens. Opt-in A: the selected-row tint and a 6px navy bar, so it never relies on the tint. Phones (a coarse pointer, or 600px and under) get the phone's own picker; only the trigger is styled, 48px tall.

Checkbox 24px square (4px radius), radio 24px circle with a 12px dot, both navy when on. Each sits in a 44px (48 coarse) row and the label is clickable. Switch is for settings that apply immediately, never waiting for a Save button; checkbox is for choices applied on submit. Disabled is dashed dim. Error is a 3px border plus the shared error block under the group.

Switch (board B23, Picked 2026-12-12): on and off differ by more than colour, so every switch shows a word or a glyph. Default, look C: a square 56 by 28 track (4px radius, 2px navy border) with a 20px square knob (2px radius); off is paper with a navy knob on the left, on is navy with a paper knob on the right and a `3px 3px` pink shadow; the state word ("Off", "On") sits beside the track, 16px, 700 off and 800 on. Opt-in A: a 64 by 32 pill with the word inside (13px 800) and a 22px round knob, navy when on. Opt-in B: a 64 by 32 pill with a 24px round knob holding a dash (off) or a check (on); the track is sunk paper off and blue on, with a `3px 3px` pink shadow. Focus is the 3px navy ring at a 4px offset. Disabled: dashed dim border, an outlined knob off, a sunk track and dim knob on. In a settings row the label and helper sit on the left and the switch on the right. L shows a 12px dither in the knob, sets `aria-busy` and flips only after success. Reduced motion: the knob jumps, no slide.

### 3.6 Chip, badge, status

Static tag: 14px 700, 6px radius, padding 3px 10px. Public is solid navy; Sign in is a 2px deep outline; Down is red fill (`#F56A76`), navy text, navy square. Not focusable. Filter chip is a Radix `Toggle`: outlined when off, navy fill with a 12px check when on.

Status badges, 18px 800 with padding 3px 12px (B5L), always with the word. Live, Paused and Down follow the On, Up and outline chips on the board; Stale and Cached are drawn on board B11 (agreed 2026-12-09). Each status differs by word, glyph and border style, so none relies on colour:

| Status | Look | Glyph | Meaning |
|---|---|---|---|
| Live | Navy fill, paper text (paper fill, navy text in dark) | Pink dot with navy border, heartbeat | Data arrived within the interval |
| Paused | 2px deep outline | Two 4px bars | User paused |
| Down | Red fill, navy text (5.27:1) | Navy square | Source reported failure |
| Stale | 2px dotted navy outline, sunk fill, "Stale, 3 min" | Hollow circle with one hand | No report for more than 2 intervals |
| Cached | 2px dashed deep outline, paper fill, deep text (7.00:1) | Stacked discs (a stored copy) | Showing a stored copy on purpose |

A badge that changes live sits in `role="status"` and never changes faster than the report interval.

### 3.7 Tool card and tracklist row

Tool card: whole card is one `<a>`; title is the accessible name. Dither header 84px (64 on phone, proposed): pink 2px dots over blue 1.4px dots on an 8px grid, second ink offset 4px, 2px navy bottom border. Body padding 16px, title 24px 800, status tag top right, description 16px. D `4px` navy shadow; H lifts; A presses. A locked tool stays a link to its sign-in with a "Sign in" tag. No dead cards. L shows skeleton dither. E turns the tag to Down (red fill, navy text, navy square).

Tracklist row, the signature list: name in the page's display face (`clamp(40px, 10cqi, 64px)` of its cell in the grid, proposed; B2 draws `clamp(46px, 7vw, 92px)` for a full-width row, which is kept only when the row spans the full content width; 800, line 0.95), one-line description 17px, status tag at the right, row padding 14px 8px. D has an invisible pink multiply bar behind. H fades the bar to 0.45 and shifts it (-4px, 3px), the name moves 4px right, 110ms. A bar at 0.6. `rowHover="tint"` (opt-in, board N2) fills the row flat with the selected-row colour and its text ink instead. In the row the Sign in tag uses a navy border and navy text (B2), because deep text on the hovered bar is 4.10:1 and on the pressed bar 3.43:1. Phone (proposed except the tag dropping under the description, which B2 draws at 600px): name `clamp(32px, 9vw, 46px)`, min height 64px, the bar follows press. The index column is off everywhere, including the home tracklist. It exists only for lists with a real order (a changelog, steps), 18px 700 tabular.

### 3.8 J-card hero and cassette

J-card: folded layout with a front panel (name and tagline over pink disc and rings), an 88px spine (2px dashed navy sides, blue fill with 20% navy dots) and a back panel (liner credit and ship path). Crop marks and four registration marks (pink and blue circle pair, navy cross). The name is two layers in one grid cell: pink ghost offset 7px 5px (the 4px 3px small form below 48px is proposed), blue on top with multiply; `clamp(48px, 5.6vw, 76px)`, line 0.88. Under 880px of its own container (B1, not the 900px breakpoint, and not the viewport: see 2.10) it stacks and the spine becomes a horizontal band. Under 520px the two disc decorations are hidden.

Cassette, two builds with the same footprint (520 by 330, depth 56) so swapping causes no layout shift:

- 2D build, the default and the only build on phones: the `Cassette` component, one inline SVG (shipped in #102). Board B6 draws the cassette with CSS 3D transforms (perspective 1400px, two 28px-deep faces, four edge faces, three camera angles); the 2D build is its front face with no tilt, drawn on a `0 0 520 330` viewBox. Pink shell, 2px navy border, 16px radius; four paper screws with a navy slot; a paper label window (440 by 76, 6px radius, 2px navy border) with a 15px blue band along its foot and the name centred in it; tape window 296 by 88 with a 3px navy border and a 10px radius; two 56px paper reel hubs with three navy spoke lines crossing at the axle; a blue multiply trapezoid with a 2px navy border. The name is SVG text, 40 units at 800, in the page's display face (`--rt-display-font`, falling back to the text face), navy, with a pink multiply ghost under it offset by `misreg.md` (4 by 3 units). Size: fluid, `inline-size: 100%` of its column with the 520:330 ratio, at least 260px and at most `layout.cassette-max` (760px); every part scales with it, ghost offset included. There are no stepped scales: a column of 0.85, 0.6 or 0.5 times 520 gives the old sizes. Reels: idle turns in 7s, `reels="live"` in 2.4s, `reels="off"` stops; hover or keyboard focus of an ancestor marked `data-cassette-link` turns them in 1.2s (B6); reduced motion stops them. E and M (`state="empty"`) show "No tape" (28 units, 800, navy) in the tape window and no reels. It is decorative by default (`aria-hidden`, not focusable, the page says the name in text); `decorative={false}` gives `role="img"` with a `<title>`. Server-safe. The ghost follows 2.6: none while the name renders under 40px, which is whenever the cassette is narrower than 520px (`component.cassette.ghost-stack-breakpoint`). The SVG is its own size container, so a container query hides the ghost by the cassette's width, in a narrow column on a wide screen too (#235); a viewport of 600px and under also hides it, for a browser that does not take an `<svg>` as a container.
- 3D build, desktop only, section 4.

### 3.9 Toast

Radix Toast (board B22 and its Bands twin, Picked 2026-12-12). Desktop: top right, 24px inset, 400px wide, newest on top, at most 3 (overflow drops the oldest that is not an error; errors are never dropped, so with three open the stack grows past 3 instead: owner, 2026-12-22, #250), `F8` to focus, swipe right to dismiss. Phone: bottom, full width less 16px each side, above the bottom bar and the home indicator, swipe down. Every toast has a visible Close button (44px).

| Kind | Look | Behaviour |
|---|---|---|
| Working | Paper, 2px navy, `4px 4px` blue; the title and a 12px bar (Bands: the band fill) | Stays until it resolves; announced politely |
| Done | Navy fill, paper text, `4px 4px` pink (Bands: teal fill, navy word, a tick) | 5s, paused while hovered, focused or the window is in the background |
| Undo | Done plus an Undo button (44px min, 2px paper border, pink underline) | 8s; runs the inverse and shows "Undone" for 3s. If the inverse fails, an Error toast says "Couldn't undo that." with a Retry that runs it again (#299) |
| Error | Look B (default): paper with a red head strip holding a triangle and "Failed", the sentence, the reason and a Retry button, `4px 4px` blue (Bands: a panel with a coral head and the two-layer shadow, Retry the ultraviolet primary). Opt-in A: the whole toast red with a navy shadow (Bands: coral). Opt-in C: Overprint navy like Done with a red "Failed" chip and red shadow; Bands a paper toast with a tilted coral "Failed" sticker | Never times out; leaves on Retry or Close; announced assertively without taking focus |

Retry turns the same toast into Working ("Retrying", with the bar), then Done, or back to the error if it fails again. Working turns into Done in place under one toast id: the surface changes in 140ms and the live region announces once ("Done. Loop saved."). Never stack both. The provider's own live regions, on the page before any toast, announce errors assertively and the other toasts politely; that is the behaviour `role="alert"` stood for here. Radix's announcement is off, because Firefox with NVDA does not speak it (#249). Reduced motion: toasts appear in place, no slide or tilt, and the Working bar is still.

### 3.10 Dialog, confirm, typed confirm

Dialog (forms, information) and AlertDialog (confirmations). Panel paper, 2px navy, `8px 8px` blue, padding 24px, 480px wide (640 for forms), title 26px 800. Overlay is navy at 60% with a 6px dither layer. Focus is trapped and returns to the trigger, or to what had it before when there is no trigger. Enter 180ms (scale 0.98 to 1, fade), exit 120ms.

Phones: bottom sheet, full width, 3px blue top rule, 40 by 6 dither drag handle, max 85dvh, 240ms, safe-area padding. Buttons stack full width.

Confirm: the title states action and object ("Delete 3 loops?"), the body states the consequence and whether it can be undone, buttons are Cancel and the verb ("Delete 3 loops"), never OK or Yes. Initial focus is Cancel.

Typed confirm, for irreversible actions (deleting an account or environment, revoking all peers): body lists what is lost with counts, then "Type **loop-prod** to confirm" with the string in a mono chip. Match is exact, case-sensitive, trimmed. The Danger button is `aria-disabled` until it matches, then a "Matches" message with a check glyph appears. Initial focus is the input.

### 3.11 Command bar

Desktop: Radix Dialog plus `cmdk`, opened by `Ctrl K`, `Cmd K` or `/` outside a field, and by a visible Search button. Panel 640px, top 15vh, `8px 8px` blue. Input row 56px with a 3px blue bottom rule and an Esc chip (14px 700, 2px navy border) at the right. Groups (Tools, Pages, Actions) have 16px 800 deep labels in normal case. Options are 44px; the selected one is pink-tint with a 6px navy left bar and a 3px navy outline for forced colours. Gated tools are filtered out, never shown disabled. No results: dot field with "No matching command" and "Try a tool name or a page." Error row: "Search failed. Press Enter to retry."

Phone: a bottom sheet from the Search slot, 85dvh tracking `visualViewport`. The input is pinned at the bottom above the keyboard (56px) and results grow upward with the best match nearest the thumb; rows are 56px. An empty query shows 4 large suggestions and the latest tool. Swipe down, Esc and the back button close it (it pushes one history entry).

### 3.12 Navigation

Desktop header: wordmark left (22px 800, no underline), links right (18px, 28px gap), Search button at the far right with its key hint. Skip link is the first tab stop. A second group (#312), such as a segmented nav, may sit between the wordmark and the links; it has its own accessible name and stays at every width. On a phone the links can also stay beside the wordmark with the search (`phoneLinks="inline"`, board W8m, #387): two rows of 48px targets, about 120px in all, with the links that don't fit in the footer; one row, about 63px, when there is no second group.

Three opt-ins (board B34, owner, 2026-12-23, #422), none of them on by default:
- **A frame round the wordmark** (`wordmarkFrame`), on raised paper with the button's border and radius: `"shadow"`, the owner's pick, casts the theme's main hard shadow and lifts on hover as a button does; `"line"` is the border alone; `"label"` has a stripe across the top, as on a tape's label, blue in Overprint, the five bands in Bands and press blue in Gazette.
- **The links in the middle** (`linksAlign="center"`): of the header from 900px, and on a phone of the space between the wordmark and the controls. Where the controls leave no room for that, the links move over.
- **It stays while the page scrolls** (`sticky`), on a solid ground, so text passes behind it and never through it. What the browser scrolls to, a heading or the focus, stops below it. On a screen under 500px high, such as a phone on its side, it scrolls away. It has the page ground's colour; for a ground that is a picture, `ground` gives the header that ground, drawn for its own size.

Phone bottom bar: fixed, paper, 3px blue top rule, 64px plus safe area, 5 equal slots at least 64px wide: four destinations plus Search or More, never six. Each slot has a 24px glyph over a 14px 700 label; labels always show. Current: label 800, filled navy glyph, a 5px pink bar across the top of the slot, `aria-current="page"`. A shifts the glyph 2px down on a sunk-paper background. F is a 3px inset ring. The bar stays visible while scrolling and hides only while the keyboard is up (visual viewport drops more than 150px). Pages add bottom padding equal to the bar. The phone header is the wordmark only, plus the second group when there is one. A site without a bottom bar may keep the links instead, stacked in a row of their own under it (#312). One primary `<nav>` is in the accessibility tree per breakpoint.

### 3.13 Table

Native `<table>` with `<caption>` and `<th scope>`. Head has a 3px blue bottom rule, weight 800. Rows have 2px dotted blue separators, numbers right-aligned and tabular, ids and hosts in 14px mono. Inked variant (dashboards): blue head with 20% navy dots, paper 20px 800 text (section 11, item 10), 2px navy outer border. Sortable header is a button with `aria-sort`. L is 5 skeleton rows at real widths; E is one full-width row with the error block and Retry; M is a dot field saying what is missing and the next action. Selected row is pink-tint with a 6px navy bar.

Phone (600px and below): each row is a stacked record (2px border, 12px padding, 18px 800 title, label and value pairs in a `dl`; low-priority columns move to "More"). A sortable table keeps its sorting there (owner, 2026-12-22, board B28; #234): above the records, one native picker holds every order in plain words ("Runs, highest first"). The column and its direction apart (`split`) and a chip for each column (`chips`) are opt-ins. Wide tabular tables scroll inside a `tabindex="0"` region with a sticky first column and a dither-dot edge, not a gradient.

### 3.14 Live chart

2px navy frame, plot 240px high (with `height="fill"`, alone in a grid cell at lg and up, it grows to fill the row beside the log, up to 520px), 3px navy baseline, one 25% gridline, "Older" and "Newest" labels, legend above. Bars are blue with 2px top radius and 1px of padding on each side; a pink second ink on the lower part overprints to `#002284`, and the share is also printed as a number. When the caller names the share, the legend shows a second key for it and the readout, tooltips and table use that word (#315). 40 bars, newest on the right. A report shifts the row left one slot and the new bar appears at its height with no animation, as on B5L. The Y scale is fixed per chart.

A missing report is a gap, never zero and never interpolated: full-height ghost with a 2px dotted deep outline and 30% blue dither fill, shown as "No report" in the table view. A real zero is a 2px bar. Three gaps in a row set the Stale badge.

D streaming with the Live badge. H shows a Radix Tooltip (time, value, share). F makes the plot one tab stop (`role="group"`, `tabindex="0"`, labelled with the summary); arrows step through bars, Home and End jump, and a readout line below updates (not a live region, linked with `aria-describedby`). The bars are `aria-hidden`. X Paused: bars freeze, readout "Paused since 14:32". L is 40 skeleton bars. E keeps the frame, shows the error block and Retry over the dimmed last data. M is a dot field with "No reports yet" and the expected interval. The summary label updates at most every 30 seconds. "Show as table" holds the full alternative, the same control as under every data chart (#390, 14.8). B5L draws the plot as `role="img"`; that is replaced here because an image role hides the arrow navigation.

Phone: 24 bars, 200px high, bars 10px minimum with a 2px gutter, tap a bar to see its value in a readout row (no hover), table view is stacked records.

### 3.15 Live log

A `div role="log"` with `aria-live="off"` wrapping a `ul` (a `ul` cannot take the log role), 2px navy border, fixed height (12 rows of 48px). Row: time (mono 15px, tabular, 72px), source (15px 700, 96px), domain (mono 16px, wraps anywhere), result chip (112px, 16px 800); in a log narrower than its 440px minimum the row takes the phone's two-line form: Allowed is a 2px solid navy border; Cached a 2px dotted deep border; Blocked a 24px blue square with a 12px pink square overprinted, plus the word. These are the DNS words and marks; a log of anything else names its own results and noun, and each result takes one of the four looks: solid, dotted, the overprinted mark, or failed, a red fill with a navy square (#316). New rows slide in from the top over 420ms; the list keeps the last 12.

Streaming pauses while the pointer is over the list or focus is inside, with a bar "Paused while you read. 3 new." and a "Catch up" button. Pause is a Radix Toggle ("Pause" and "Resume"). Phone: 8 rows, two lines each (time and chip, then subject), min 56px, tap to expand, pause bar sticks above the list. M is "Waiting for the first query" on a dot field.

### 3.16 Counter, ticker, heartbeat

Counter: 32px 800 wdth 75 tabular in a `dd`, label above in 16px 700; reserve width in `ch`. Changed digits roll over 300ms. A delta is text ("+12 in the last minute"), never colour alone. Zero is a real value; no data is an en dash with the reason ("No reports"). Not a live region. Two per row on phones at 28px (proposed).

Heartbeat: an 18px pink dot with 2px navy border, then "Live" or "Paused" and "Last report 12s ago" (tabular, 190px minimum). On each report the dot scales 1.35 to 1 and a ring grows 0 to 12px and fades, 900ms ease-out, once. Retrigger by alternating two identical animation names. Paused is a hollow dot, Down a navy square, Stale a dotted outline. It cannot flash more than 3 times a second. Phone (proposed): the heartbeat and the status word sit in one 56px line above the counters, "Last report 12s ago" shortens to "12s ago", and the dot is 18px as on desktop. Reduced motion: no scale or ring; the dot fills navy for 900ms.

### 3.17 Page states and skeleton

- Empty: dot-field panel with a 2px dotted blue border, a 26px heading saying what is missing, one sentence why, one Primary button that says what to do.
- Loading: the final layout in skeleton blocks, `aria-busy`, hidden "Loading" status. After 3s "Still loading." After 15s it becomes the error state with Retry. On a slow connection (8s) the line adds "Your connection looks slow."
- Error: 56px red strip with a triangle glyph, 2px navy border, heading in plain words, what the user can do, Retry (Primary), a link home, a mono error code in a thin frame, as tall as the "Copy details" button beside it. 404 uses the same layout without red: "That page is not here." Focus moves to the heading; `role="alert"` once.
- Offline: a persistent sunk-paper bar above the bottom nav: "You are offline. Showing data from 14:02." Live indicators turn to Paused and network actions are disabled with a reason.

Phone (proposed): empty and error states put their one button full width at the bottom of the content, the error code and Copy details sit in the "Details" sheet, and the offline bar sits above the bottom bar.

Skeleton: blue dots at 35% on a 6px grid with a dotted border for large blocks. Shimmer is the grid drifting 6px over 900ms; no gradient sweep. Blocks match the real box size so nothing shifts. Region is `aria-busy`; blocks are `aria-hidden`. Content fades in over 140ms.

### 3.18 Footer, progress bar, tooltip

Footer (B5L, B6): 3px blue rule above, 24px top padding. Wordmark 20px 800 at the left; links (Resume, GitHub, Email) 18px, 28px gap, 44px high, at the right. It wraps with an 8px by 24px gap. On phones the links stack into 48px rows above the bar's reserved space.

Progress bar: Radix Progress, 12px high, 2px blue border, 6px radius (B4 working bar). Indeterminate fills with blue 1.4px dots on a 6px grid drifting 600ms. Determinate fills with blue plus 5px dither at 0.35 (B7) and prints the percent next to it as text. Reduced motion: the drift stops and the bar shows a static dither.

Tooltip (proposed): Radix Tooltip. Paper, 2px navy border, 6px radius, `4px 4px` navy shadow, 16px 700 navy text, padding 6px 12px, 240px maximum width, delay 300ms, closes on Esc. It opens on focus as well as hover. It never holds information that is only there: phones show the same value in a readout row instead (no hover on touch).

### 3.19 Code block and copy button

`CodeBlock` shows a snippet the reader can copy in one press; `CopyButton` is usable alone and is the block's end cap (issue #306, boards W3, owner's pick 2026-12-20). Props in, no fetching, no syntax highlighting.

**Option 1, the label bar (default in every theme).** An 8px ink strip across the top (Overprint blue; Bands the five band inks as solid segments; Gazette none, the carbon frame and the rule under the caption instead), a caption bar (text face 700), and the code in a sunk well in `--rt-font-family-mono` at the `text.code` style (16px, 1.4), 14px at 600px and under as a component-local size. Long lines scroll sideways; the well is a focusable region named by the caption (`overflow-wrap` is forced to normal, which overrides Gazette's phone `anywhere` on `text.code`). With no caption the block is one row: the code with the copy button at its end (an install command). `wrap` (opt-in, #387) wraps long lines instead, for a command that has to be read whole on a phone; the well is then no tab stop.

**Option 2, the inked plate (`variant="alt"`, opt-in).** A solid plate in the darkest ink (navy, navy, carbon) holding the code in paper, a paper caption tab on its top edge and an outlined paper copy button in the top-right corner. Overprint casts the 5px panel shadow (blue), Bands the two-layer bubblegum and ultraviolet shadow, Gazette none.

**CopyButton.** A 2px-framed cap, 44px high (48px coarse); in the block it keeps only a rule on the inline-start side. Words and shapes: Copy (two squares), Copied (a tick), Select (a dashed square with closed corners). All three words sit in one grid cell, so the width never changes.

| State | Look |
|---|---|
| Rest | Raised paper, text-primary word, border-strong frame |
| Hover | A 5px foot bar slides up (Overprint pink, always with the underlined word as the second cue; Bands magenta; Gazette press blue) and the word is underlined |
| Focus | A 3px ring in the border ink, drawn inside the cap |
| Copied | `state-ok` fill, `state-on-ok` word and a tick (Overprint navy and paper, Bands teal and navy, Gazette carbon and raised paper), announced politely, back after 2s; in the plate, a paper fill with a plate-ink word |
| Select | No clipboard API, or a refused write: a dashed border, a dashed square and the word "Select"; pressing it selects the code so the reader can press Ctrl+C or Cmd+C |

Contrast uses existing pairs only: text on the sunk well (navy on paper sunk, carbon on Gazette sunk), paper on navy and raised on carbon (the plate), navy on teal (Bands Copied). Reduced motion removes the bar's slide.

### 3.20 Steps

Things to do in order (owner, 2026-12-22, board B27; #325). An `<ol>` with a heading, a line of text and optional content for each step; the content sits beside the text once the list is 900px wide, and under it below that. The number is a 56px filled square in the primary fill. Opt-ins: `track`, 48px outlined circles on a 4px dotted line, and `numeral`, a 64px condensed number with no box. The drawn number is hidden from screen readers and each heading starts with a hidden "Step 1:". Only for lists with a real order.

### 3.21 Disclosure

A control that opens the block under it, on the native `<details>` element (owner, 2026-12-22, board B27; #325). The default is a full-width framed row, 52px high, with a plus that becomes a minus; the open block sits inside the same frame. Opt-ins: `button`, the secondary button with a chevron and its block in a frame of its own, and `link`, underlined words with a chevron and a 4px rule beside the block. The control's words do not change with its state; the mark's shape does. Several with one `name` keep one open at a time.

### 3.22 Menu

A button that opens a short list, on the native `<details>` element (owner, 2026-12-23, board B35; #424). It has three jobs, each a part of its own: places to go (`MenuLinks`, a `<nav>`), a choice of one (`MenuChoice`, native radios) and things to do (`MenuActions`, buttons). A 2px dotted line parts two lists in one menu.

- **Button:** 48px high, raised paper in the 2px border ink, flat, with a chevron that turns up when it is open.
- **List:** raised paper, the 3px border, the 4px shadow (carbon in Gazette), 6px of padding, 8px under its button. Rows are 48px at 17px 700; the one under the pointer is sunk. It is as wide as its longest row, from 200px to 320px, and moves over when it would leave the screen.
- **The row you are on:** filled in the primary fill, with a tick. Opt-ins: `currentLook="tick"`, the tick alone, and `"bar"`, the selected tint with a 6px bar at the start.
- **A row that deletes:** the danger shape before the word (a square, Gazette's triangle), and the question that follows has the red button. Opt-in: `dangerLook="fill"`, a red row, outlined in a dark form as the Delete button is. The red outline that was drawn for light forms is not offered: 2.3 bans red as a border on paper.
- **On a phone:** the same, under its button. Opt-in: `phone="sheet"`, from the bottom of the screen at 600px and below, over a scrim, with a close button.
- **To close it:** Escape, a press elsewhere, the focus leaving, a link or an action. A choice leaves it open. It is a plain list to a screen reader, not `role="menu"`, so Tab moves through it.

## 4. Platform

Layout follows width. 3D follows capability. Interaction (targets, hover) follows `(pointer: coarse)`.

| Tier | Condition | Gets |
|---|---|---|
| Phone | width 600px and below | 2D only, stacked records, bottom sheets, 48px targets, native select |
| Compact | 601 to 899px, or any touch device | Mobile interaction rules, bottom bar, 2D cassette at 0.85, no 3D |
| Desktop | 900px and up | Top nav, hover, command palette, 3D when the gate passes |

Breakpoints: `xs` 400, `sm` 600, `md` 900 (bottom bar hides, top nav shows, 12-column grid starts), `lg` 1120, `xl` 1280, `2xl` 1440, `3xl` 1680, `4xl` 1920 (proposed; layout in 2.10). Content has a 2200px ceiling, centred (it binds at a 2328px viewport). A touch tablet gets mobile interaction rules at any width and the static cassette. There is no 3D tier for touch devices.

### 4.1 Desktop 3D (React Three Fiber)

Three.js is used liberally on desktop, with a riso dither and halftone look. Every 3D object is decorative or restates data that is already in HTML.

riso-tape ships the building blocks, not the objects (decided 2026-12-10): the `./three` export of the core package gives `RisoMaterial` (the dither, overprint and misregistration plate below, for any geometry) and the gate below as `canRender3D` (also alone in `./three/support`, which imports no three). The objects in this table, their scenes, the shared canvas and the 2D fallbacks are built by the consuming app; the playground keeps its versions as examples.

| Place | Object | Behaviour | Fallback, and on phones |
|---|---|---|---|
| Home hero | Cassette | Idle tilt (10s, 5 degrees X, 9 degrees Y, board B6), reels at 7s, pointer parallax up to 6 degrees, three camera presets (three-quarter, front, edge, board B6) | 2D SVG cassette (3.8) at the same size, no tilt |
| Loaders | Reels | 1.2s spin replaces spinners on tool runs | The 48px SVG reel pair from B5L, same spin, stopped under reduced motion |
| Tool cards | Small object per tool on hover or focus | Rises and turns for 220ms | Card is static; the lift and shadow of 2.8 still apply |
| Live dashboards | Reel or tape counter driven by query rate | Speed tracks rate, stops on Paused, mirrors the HTML stats | The B5L SVG reels at 2.4s, hidden on phones (the heartbeat and counters carry the state) |
| Titles | Extruded Tilt Prism type | Section openers | The same words in Tilt Prism or Bricolage 800 as flat text |

No 3D in forms, tables, the command bar or any text area.

Rendering: unlit flat materials, one colour per ink, no PBR, no shadow maps. Overprint by separate ink passes with multiply. Pink pass offset 2px in screen space. The dither is in the material, not a post pass: Bayer 8x8 ordered dots in cells of 2 CSS px times DPR (`dither.shader.cell`; owner, 2026-12-23, board B30: 2px reads as a tone and keeps spokes and edges clear). 6px, a bold pattern, is an opt-in through `dot`. No bloom, blur or SSAO. Under 5k triangles per object; one 256px label atlas for the cassette.

Budget, for each page: 200 KB gzip for three, R3F, drei and the scene, lazy-loaded (most of it is three's WebGLRenderer, which cannot be tree-shaken, so register only the classes used with R3F `createRoot` and `extend` instead of `<Canvas>`); 200 KB of models; under 30 draw calls; under 5k triangles per mesh; 8 ms GPU and 4 ms JS per frame at 60 fps (medians; drop to 30 fps when missed for 2s); 10 MB of buffers and textures, beside the canvas's own frame; nothing drawn while every slot is off-screen or the tab is hidden; DPR capped at 1.5, dropping to 1 under 40 fps for 2s; one canvas per viewport, others use `frameloop="demand"`. First-load JS on any route is unchanged: the 3D chunk loads after LCP and idle, behind an IntersectionObserver when the host is within one viewport.

Measured (#123, 2026-12-23) in the playground on a laptop's integrated GPU (Intel UHD 630 with a Core i5-8300H, Windows 11, Chromium on Direct3D 11, 1440 by 900 at 1.5 device pixels, 5 s a slot):

| | Cassette | Reels | Hemicycle and towers | Cut word and disc piles (#412) |
|---|---|---|---|---|
| Frames a second | 60 | 60 | 60 | 60 |
| GPU ms a frame, median | 4.2 | 2.2 | 4.7 to 5.0 | 3.1 |
| JS ms a frame, median | 1.0 | 0.8 | 0.5 | 0.9 |
| Draw calls | 16 | 12 | 21 for both | 26 for both |
| Triangles a frame | 3,888 | 1,112 | 4,832 for both | 24,361 for both, 2,252 in the largest mesh |
| Buffers and textures | 5.4 MB for the page | | 0.3 MB for the page | 1.1 MB for the page |
| Code, gzip | 198.4 KB for the page | | 197.5 KB for the page | 197.4 KB for the page |

The cassette and the reels can be on screen together: 28 draw calls, 4.7 ms of GPU and 1.1 ms of JS a frame (#414, where the cassette's flat parts became one mesh an ink).
Off-screen and in a hidden tab nothing is drawn. Phones and touch tablets never request the code. Loading blocks the main thread in tasks of 50 to 190 ms on that machine; that has no budget yet. Recheck with `npm run measure` in `playground/` while `npm run preview` runs: it wraps WebGL and `requestAnimationFrame` in the page, times the GPU with `EXT_disjoint_timer_query_webgl2`, and fails over budget. It needs a real GPU, so CI checks only the code size.

Loading: the server renders the 2D SVG build at the same size. If the gate passes, the client lazy-imports its 3D scene and cross-fades over 180ms after the first frame draws. Gate: `(min-width: 900px)`, `(pointer: fine)`, `(hover: hover)`, no reduced motion, no Save-Data, WebGL2, `deviceMemory` of 4 or more when reported, `hardwareConcurrency` of 4 or more. Fall back to 2D for the session when the context is lost twice, the first frame takes over 2s, or the budget fails twice. Tier 2 (dither pass off, DPR 1) is used before tier 3 (static). The building blocks ship in the core package as the `./three` and `./three/support` exports, with three as an optional peer dependency; an app that imports neither installs and loads nothing 3D.

Accessibility: the canvas is `aria-hidden`, not focusable, `pointer-events: none` (the hero reads pointer position from `window`). Any meaning (names, counts, status) is in HTML next to it. Nothing is only possible in 3D; keyboard users get the same hover speed-up through focus on the cassette's link. Reduced motion renders one still frame or the static build. Hidden tab pauses the loop.

### 4.2 Mobile

Same tokens, inks and type; different layout and interaction. Written first, desktop adds to it.

- Navigation is the bottom bar and bottom sheets. Nothing important sits in the top 25% of the screen except the page title. No hamburger holding primary navigation.
- Primary actions live in the bottom 40% of the screen, above the bar, in thumb reach. Secondary actions go into the sheet. Destructive actions are never in the easiest reach zone and always confirm in a sheet.
- Forms put the submit button in a sticky bar above the keyboard.
- Targets 48px, 12px gap (8px floor). Inputs 48px at 18px text.
- Gestures are additive only (swipe to dismiss sheets and toasts). Every gesture has a visible button. Pull to refresh is not used; live data is already live.
- Dashboards show a summary first: 2 to 4 headline counters, one status line and one sparkline, then "More". Charts 24 bars, logs 8 rows, tables stacked records, lists 5 rows with "Show more". Drill-in opens a full-screen sheet per panel. The compact view is the default; there is no density toggle.
- No WebGL, ever, on this tier. Dither is CSS gradients on a 6px background, never canvas. One display face plus Bricolage; static axes. Rubik Wet Paint and Kablammo are off.
- Live ticks every 1s on phones, pausing when the tab is hidden or the sheet is closed.
- Data saver (`saveData`, or 2g and 3g): poll every 30s, no streaming, fallback images under 30 KB, one display face.
- Offline: the bar in 3.17, last-seen time, retry in place for any action that can fail.
- Use `dvh`, `visualViewport`, `env(safe-area-inset-*)`, and `touch-action: manipulation` on controls.

## 5. Motion

Motion is short and mechanical. Nothing bounces. Transform, opacity and box-shadow animate; the dither drift and the skeleton shimmer animate `background-position`.

| Token | Value | Use |
|---|---|---|
| `press` | 80ms ease | Active, switch snap |
| `hover` | 110ms ease | Lift, release |
| `state` | 140ms ease-out | Checkbox, radio, switch thumb, error in |
| `enter` | 180ms ease-out | Dialog, palette, toast in |
| `exit` | 120ms ease-in | Always shorter than enter |
| `sheet` | 240ms ease-out | Phone bottom sheet |
| `digit-roll` | 300ms ease-out | Counter digits |
| `readout-step` | 120ms | Sixtyfour simulation step |
| `row-in` | 420ms ease-out | New log row (from 16px above, fade). Chart bars do not animate on the board |
| `beat` | 900ms ease-out, once | Heartbeat |
| `pulse` | 1.6s infinite | Opacity 1 to 0.25 on a marker |
| `dither-drift` | 600ms linear | Loading bar and button |
| `skeleton` | 900ms linear | Skeleton shimmer |
| `reel` | 7s idle, 1.2s hover or focus, 2.4s live feed | Reels |
| `tilt` | 10s ease-in-out alternate | Cassette sway |

Live data rhythm: tick 500ms on desktop, 1000ms on phones, 5000ms under reduced motion, 30000ms under data saver. One DOM update per tick, never per event. Older rows move without animating so only one thing moves at a time. At most one pulse per 500ms per indicator; extra events only change the number. Streams keep the last 12 rows (8 on phones). The word for state is always shown: "Live", "Paused", "Offline", "Reconnecting".

Page and section transitions are plain cuts. Entrances: content is present on load; only the hero object and new live rows animate. No scroll-triggered reveals. Lists stagger 40ms per item for at most 6 items.

Gazette lifts two of these rules, for charts only: bars, dots and lines build once, the first time a chart is on screen, and tween when its data changes (14.6).

Reduced motion (`prefers-reduced-motion: reduce`, or a "Pause live updates" setting that applies regardless): transitions are instant, spin, tilt, pulse and slide are removed, the heartbeat fills solid for 900ms, feeds batch every 5s without flashing, readouts freeze on one frame, 3D falls back to static, page transitions are cuts.

## 6. Writing

- Say what happened, then what to do. "Upload failed. The file is over 10 MB. Choose a smaller one."
- Plain words, sentences not symbol fragments, sentence case everywhere. No all-caps labels, no tracking.
- Buttons are verbs naming the result: "Save resume", "Delete 3 loops". Never "Submit", "OK" or "Yes".
- Link text is the destination or action. No arrows appended, no "click here".
- Numbers are exact with units: "212 ms", "1,284 queries".
- Times: relative under an hour ("4 min ago"), otherwise absolute in the user's zone ("14:02"), with the absolute value in a tooltip.
- Meta lines use separate elements with full words, not strings joined by dots.
- Empty states say what is missing and the one action that fills it.
- Errors blame no one. "Could not save the loop." Never "oops", never "something went wrong" alone.
- Destructive confirms name the object and the consequence: "Delete 3 saved loops? This cannot be undone."
- Live status words: Live, Paused, Offline, Reconnecting.
- Phone copy is at most 60% of desktop length for the same message; move the explanation to a "Details" drill-in.
- No emoji, no exclamation marks, no "we" in system messages.
- Screen reader text matches visible text. Live regions announce at most once every 10 seconds, politely.
- Project copy (docs, specs, commit messages, blog) is plain: no throat-clearing, no rhetorical flourishes, no summary paragraph that restates the section.

## 7. Accessibility

WCAG 2.2 AA is the floor. The per-component checklist, how each rule is checked and the manual test pass are in [`docs/accessibility.md`](docs/accessibility.md).

- Contrast per section 2.3. Blue on paper (4.21) is for borders, rules and 24px bold text. Pink is never text and never the only cue.
- Targets 44px desktop, 48px coarse, above the 2.2 minimum of 24px. Focus ring 3px at 3:1 or better; bottom bar and sticky bars never cover a focused element (`scroll-margin`).
- Every swipe or drag has a button. Help and navigation keep a consistent order.
- Keyboard: all functionality reachable; skip link first; chart plot is one tab stop with arrow navigation; `F8` for toasts; command bar on `Ctrl K` and `/`.
- Status carries a word and a shape. Hover effects have press and focus equivalents.
- Motion per section 5; nothing flashes more than 3 times a second.
- Forced colours: borders and rings fall back to `currentColor`; overprint and dither are decoration and never carry the only signal.
- Canvas content is `aria-hidden` and duplicated in HTML. Ghost text is `aria-hidden`.
- Radix attributes are never stripped. Route-level errors move focus to the heading and announce once.

## 8. Do and don't

Do:

- Use blue and pink as inks on cool paper, navy and deep blue for text.
- Use multiply (screen in dark) overprints, dither dots and static misregistration.
- Put a word and a shape on every status.
- Pick display faces by role from section 2.6, one per page plus Sixtyfour for readouts.
- Make the dashboards stream, tick and pulse, with a reduced-motion path.
- Ship the 2D build first and layer 3D on only where the capability gate passes.
- Keep primary actions in thumb reach on phones.
- Write real text in the DOM and decorate it.
- Use the width of the screen: a fluid page margin, a 12-column grid, side-by-side before stacking (section 2.10).

Don't (every item below is banned):

- Cream or warm paper in Overprint. The ground is cool `#F1F2EE`. (Bands and Gazette have their own grounds, 13.2 and 14.2.)
- A near-black ground with one accent colour (every theme). Dark theme is Night stock, a deep overprint blue with both inks in play.
- Teal in Overprint. (Bands uses neon teal `#03CEA4` for OK and decoration, 13.3; Gazette's swing ramp has a teal pole, 14.3.)
- Instrument Serif, IBM Plex, Space Grotesk, Inter, JetBrains Mono.
- A masthead over a 2px rule with hairline rows (every theme; kept for Gazette by the owner, 2026-12-13).
- Tracked all-caps labels.
- Middle-dot meta strings.
- A "->" or arrow glyph appended to link text.
- Numbering (01, 02, 03) on any list without a real order, including the home tracklist.
- Gradient washes as decoration, outside the sanctioned finishes: Overprint's holo foil and duo prism (2.12), Bands' Aurora mesh, holo sheen and band stripes (13.2), and Gazette's split fountain on grounds (14.2).
- Emoji.
- A generic SaaS card kit.
- Chakra.
- In Overprint: pink text, red text on paper, or pink as the only indicator. In Bands: coral or teal text on paper, coral for anything but failure and decoration, or any colour as the only indicator. In Gazette: a data ink as text or as a status, pink text, or any colour as the only indicator.
- Blur shadows, glow, bounce easing.
- A third display face on a page, or a display face for body text, buttons, labels or navigation.
- 3D that carries information not present in HTML, or 3D on phones.
- Framing the portfolio around BGM Looper.
- A fixed narrow container, a lone column of equal items, or a row where content fills less than about 60% of the width at 1120px and up without a stated reason. Prose keeps its 60 to 68ch measure as a column, with a related column beside it.

## 9. Tokens

All values are in `tokens/tokens.json` (W3C Design Tokens format, 1029 tokens). Groups: `ink`, `paper`, `night`, `overprint`, `band` (the Bands primitives, 13.1), `gazette` (the Gazette primitives, 14.1), `data` and `pattern` (the shared data inks and screens, 14.3), `color.light`, `color.dark`, `color.bands` and `color.gazette` (semantic roles, with the data roles under `color.*.data`), `dither`, `misreg`, `font`, `display-face`, `typography.desktop` and `.mobile`, `space`, `layout` (page margin, ceiling, measure, grid columns and gaps, section gaps, track minimums, cassette maximum), `target`, `radius`, `border`, `focus`, `shadow`, `motion`, `z`, `breakpoint`, `three`, `component`. Values DTCG has no type for (strings, booleans, em, %, vh and dvh units) and the font axis ranges sit in the root `$extensions.riso-tape`. Dark-theme shadows use `color.dark.shadow.*`; the `shadow` group's colours alias the light theme and are swapped by the theme. How tokens are named, tiered, added, changed and deprecated is in [docs/tokens.md](docs/tokens.md).

The Tailwind `@theme` file maps colour, font, type, radius, shadow, easing and breakpoint tokens, but not `space`: Tailwind keeps its default 4px spacing base, so `p-4` is 16px as every Tailwind user expects. Every `space` step is a multiple of 2px and so has a default utility (`p-0.5` is 2px, `p-18` is 72px); the `--rt-space-*` variables keep the pixel names.

## 10. Delivery shape

Tokens compile to CSS variables (each theme under its own `[data-theme]`) and a Tailwind v4 `@theme` file. Components are React 19 built on Radix, copied-in shadcn style or imported. 3D building blocks are the core package's `./three` export (optional peer dependency: three); apps bring their own scenes, with or without R3F. See README.md.

### 10.1 What belongs in riso-tape

riso-tape is a public design system: anyone may use it, and ashutosh-pandey.com is only its first consumer. A component belongs here only if a second project could use it unchanged, passing in its own data.

- Components take everything through props. They never fetch data, never call an API, never name a product, a person or a site, and hold no copy beyond generic state labels (Live, Paused, Down, Stale, Cached, and the like).
- Generic, so they belong here: Button, fields, Chip, StatusBadge, Table, Toast, Dialog, CommandBar, LiveChart, LiveLog, Counter, Heartbeat, Skeleton, CodeBlock, CopyButton, and the 2D cassette (the system's visual identity). The 3D cassette and other three.js objects belong to the app: riso-tape provides the material and the gate they are built from (4.1). ToolCard, Tracklist, SiteHeader, BottomBar and Footer belong too, as long as their titles, links and items arrive as props.
- Site-specific, so they belong in the consuming app: a page that assembles these parts (the DNS dashboard: which counters, which chart, what "blocked" means), lists of real tools or links, hero copy, and anything that knows an app's API or data shapes. For ashutosh-pandey.com that app is `supreme-enigma`.
- When unsure, build it in the app first and move it here once a second place needs it. Making a component generic later is cheaper than untangling one that was made generic too early.
- Site-shaped work may live here as **examples**, to show people what the system can build: the 3D showcase's live DNS panel and cassette hero (`playground/`, generic since #385), and other screens drawn from ashutosh-pandey.com and its tools. Examples run on fake, seeded data and are never part of an npm package. They are assembled only from the public components and tokens, the way any consumer would, so each one doubles as proof that the components are enough. When an example needs something the components lack, the gap is fixed in a component, not patched in the example. The production versions of these pages are still built in `supreme-enigma`.

## 11. Decisions and defaults

Decided 2026-12-07:

1. Touch tablets get the static cassette. There is no 3D tier.
2. ~~The 3D layer ships as the optional package `@datacrusade1999/riso-tape-3d`.~~ Replaced 2026-12-10: 3D building blocks ship in the core package as the optional `./three` export (three is an optional peer dependency), and finished 3D objects such as the cassette belong to the consuming app (#160).
3. A Down service is red (`#F56A76` fill, navy text, navy square). Pink is no longer used for Down. Red is for failures (Down, Stale banner, errors) and destructive actions.
4. List numbering is off everywhere, including the home tracklist. The index column exists only for lists with a real order.
5. ~~The dark theme (Night stock) stays in the spec and tokens, and is not shipped until it is drawn on a canvas board and reviewed.~~ Shipped 2026-12-22, below.
6. Page and section transitions are plain cuts. The tape wipe is removed.
7. Layout uses the screen width. The 1280px container is replaced by a fluid page margin, a 12-column grid, breakpoints at 1440, 1680 and 1920, and a 2200px content ceiling for ultra-wide screens only. Prose keeps a 60 to 68ch column with a related column beside it. Lists of equal items become grids whose last row stretches. Section 2.10 has the rules. The values are proposed.

Decided 2026-12-12 (owner; every board marked Picked on the canvas):

1. riso-tape has two themes, Overprint and Bands (section 13). Overprint stays the default and the canonical spec; Bands is opt-in.
2. Bands status: teal is OK, coral is failure, each always with a word and a shape. This lifts "no green" for Bands only.
3. Bands screens use the Aurora mesh ground (B20); the other five B20 grounds ship as opt-in options.
4. Bands call to action: lift and press with a two-layer coral and teal shadow, plus an optional sticker (B18). Bands loading: a progress fill with the sticker waiting (B19).
5. Bands palette cuts: Full bands, Nile night and Band rule (B16), and every B17 variant, chosen by context.
6. Overprint add-ons: holo foil on real parts (B14) and duo prism Shard bands (B15), opt-in (2.12).
7. Where each theme fits (Showcase, S1 to S6): Overprint for long reading, calm dashboards under load and printed matter; Bands for launches, onboarding and celebration, drops, toasts and friendly errors.
8. ~~The canvas compares the themes in paired rows by topic, with each theme's extras listed on the page; the strict one-to-one comparison was dropped in favour of showing each theme's strengths.~~ Replaced 2026-12-13 (item 9 below).

Decided 2026-12-13 (owner; boards G1 and G5 to G9):

1. riso-tape has a third theme, Gazette (section 14), for dense civic data. It is opt-in, like Bands. Ballot, an earlier data-theme proposal, is dropped.
2. Everything on G1 and G5 to G9 is approved except the page ground. The page ground was lilac `#E6DDF8` for now, with the options on G10; it is spearmint since 2026-12-23 (board N12).
3. The split fountain is Gazette's gradient; a page with a gradient ground has no carbon banners.
4. Motion: "chart bars do not animate" and "no scroll-triggered reveals" are lifted for Gazette charts (14.6).
5. 3D: both Gazette scenes stay, desktop only, with flat fallbacks (14.7).
6. Rows: the hairline-rows ban (section 8) stays for every theme; Gazette tables keep 2px dotted rows.
7. Density: no compact table density; Gazette tables keep riso-tape's row size.
8. Data inks: one layer shared by all three themes (14.3), so Overprint and Bands pages can show the same groups.
9. The canvas has a cover page, one page per theme, and an Experiments page grouped by theme for what was tried, is in review or was replaced.

Decided 2026-12-22 (owner; boards N1 to N5, #115, #116):

1. The dark theme ships on Night stock, the deep overprint blue. The five other backgrounds on N3 (Navy ink, Black card, Charcoal, Deep blue, Plum) are opt-ins (#330).
2. Its Deploy and Delete buttons are look C on N4: a sky fill with a paper edge and a blue shadow, and an outline in red with a red square. Looks A and B are opt-ins (#330).
3. From N2: the pink panel shadow, the pink cassette and the flat pink hover bar are the defaults; the sky shadow, the night cassette and the tint bar are opt-in.
4. It turns on only where a site asks for it. Following the device is the site's choice, from a script (`docs/tokens.md`).

Decided 2026-12-23 (owner):

1. Dots on 3D objects are 2px (board B30, #275); 6px is an opt-in (4.1).
2. The hemicycle sways 6° and follows the pointer up to 6°, and the region towers rise in 600ms (14.7, #271).
3. A board gets a twin in another theme only when the component ships there and looks different (#280).
4. Tilt Prism and the melted Climate Crisis start at 56px; the other display-face minimums are confirmed (board B31, #104).
5. The Bands twins of B3, B4, B9b, B9c, B14 and B15 are not picked and will not be redrawn (#206).
6. Gazette's boards G1 and G5 to G9 are in the public copy as they are, with the real 2024 election results they were drawn on (#274). Not everything on them is a result: G8's sample candidate and G9's live feed are made up, and G8's Varanasi winners before 2024 are from memory. Stories, the site and the playground keep made-up data.
7. Board N10: six more dark backgrounds for Overprint ship as opt-ins, both reds included (2.2, #375).
8. Board N11: nine more for Bands ship as opt-ins, teal, green and red ones included (13.6, #376). This replaces the earlier view that a dark teal page sits too close to Bands' OK colour: every status has a word and a shape.
9. Board N12: seven more light pages for Gazette and their dark partners ship. The default page becomes **Spearmint** and lilac an opt-in (14.2, #377). The owner was asked about the light page; that its partner, Banknote emerald, becomes the dark default follows from the board, which pairs them, and is Claude's reading.
10. Board B32: a chart's "Show as table" is a link by default; the button and the Chart and Table switch are opt-ins (#390).
11. The site (boards W8, W8m, W9 and W10): a printed picture in each theme's hero and a Dark button in the header, light by default and remembered (#382, #383); a phone header that keeps two links (#387); the theme control themes the docs and the editor's preview (#386). Search in every header, a docs menu that stays in view and a list of sections beside the guides (#384). The Colour guide has every role of each theme, light and dark, with ratios worked out from the tokens (#388). The Themes guide shows every background with its contrast and its code, and the Type guide every display face; both had pages of their own before (#378, #389). The 3D showcase at `/showcase/` was the playground, and is generic now (#385). All built (`apps/site`, `playground/`).
12. The site's header (board B34, #422): the theme tabs became one button that names the theme beside three of its inks and opens a menu, with a moon for dark joined to its end (on a phone, a switch in the menu); the name in a frame with the theme's shadow; the links in the middle; and it stays while the page scrolls. The other two places for Dark that were drawn, inside the menu at every width and a sun and a moon for each theme, stay ideas.
13. Board B35, `Menu` (3.22, #424): the row you are on is filled with a tick, a row that deletes has the danger shape before its word, and on a phone it opens under its button. The other looks are opt-ins, but the red outline, which 2.3 bans in light Overprint.

Decided 2026-12-22 (owner; boards N6 to N9, #333):

1. Bands goes dark on Aurora night and Gazette on night lilac. The other backgrounds on N6 (Ultraviolet night, Berry, Violet blue) and N7 (Mulberry, Deep teal, Carbon) are opt-ins (#336).
2. In dark Gazette, data in the eight inks sits on a light paper sheet; the outlined form on dark is an opt-in (14.10, #336).
3. They are asked for with a second attribute, `data-scheme="dark"`, not a new theme name, so everything a site or a component keys on `data-theme="bands"` or `"gazette"` still holds. Overprint keeps `data-theme="dark"`, which shipped first. (Claude's call, public since v0.6.0, so changing it breaks people.)

Defaults accepted 2026-12-13 (owner: "for things that have a default, I'm good with those", #279). These were the open questions; each keeps its number and is now decided on the default it stated:

1. Link hover: navy colour change plus a pink underline; no darker non-text pink.
2. Federal blue text only at 24px or 18.67px bold; smaller blue text uses deep blue, and no darker blue is added.
3. Grenze Gotisch is the site's default identity face; each project may pick its own.
4. Display faces: the context map in 2.6 as written. The type boards B7 and B8 stand as specced in 2.6.
5. Rubik Wet Paint and Kablammo stay opt-in and decorative, off on phones.
6. Sixtyfour floor: 20px static, 40px animated, DNS counter tiles on phones included.
7. Mobile body size: 18px.
8. Dark hard shadows are pink and sky, as specced; the deep button's is blue and a destructive one's red (2.2).
9. Switch, Select list and the error toast have boards (B23 and B22, Picked 2026-12-12); closed.
10. The inked table header is 20px 800 paper on blue (4.21:1, passes as large text).
11. Phone command sheet: input pinned at the bottom, results growing upward.
12. Phone dialog button order: action first, Cancel last, nearest the thumb.
13. Bottom bar slots: Projects, Blog, Tools, Resume plus Search.
14. Select: Radix list on desktop, native picker on phones.
15. Dialog overlay: navy 60% with a 6px dither layer.
16. Toast: Radix Toast directly, no wrapper.
17. The Tracklist and J-card name stay in the display face.
18. Tool-card hover objects: a small object per tool, as in 4.1.
19. Live tick: 500ms on desktop, 1000ms on phones.
20. Hero pointer follow: pointer parallax up to 6 degrees, plus idle tilt.
21. Pull to refresh is not used.
22. Misregistration in the 3D pass: 2px in screen space; the 2D cassette label keeps 4px 3px at 520px wide.
23. DTCG value forms. **Settled (#117, 2026-12-09):** colours, dimensions and durations use the 2025.10 object forms (`{ "colorSpace": "srgb", "components": [...], "hex": "#..." }`, `{ "value": 16, "unit": "px" }`); the build reads them through `cssValue` in `tokens-lib.mjs` and emits the same CSS, Tailwind theme and JS as before.
24. Pause, Resume and Copy hostname keep the Deep variant until B5L is redrawn.
25. Display minimums: Shrikhand 40, Tilt Warp 40, Tilt Prism 56, Danfo 44, Bungee Shade 40, Climate Crisis 40 solid and 56 melted, Kablammo 56, Wet Paint 56. **Confirmed (#104, 2026-12-23, board B31)**, which raised Tilt Prism and the melted cut from 40.
26. The Bands roles no board set stand: secondary text Nile, confirm shadow teal, selected row blush (13.1).
27. Loud grounds (B13) stay an experiment, not part of the system (2.12).

Nothing in this section is open any more. Questions that still need the owner have their own issues (labelled `needs decision`).

## 12. Resolved conflicts

| Item | Drafts | Chosen |
|---|---|---|
| Layout switch breakpoint | 900 (colour and type draft), 1024 (platform draft) | 900, matching B3 |
| Phone density breakpoint | 600 (components) | 600 for stacking, sheets, native select; 900 for bar versus top nav |
| Bottom bar height | 64 and 56 | 64 plus safe area |
| Mobile shadow offset | 3px proposed, 4px fixed | 4px everywhere (board value) |
| Mobile chart bars | 20 and 24 | 24 |
| Sheet duration | 240ms and 420ms | 240ms |
| Number change | 110ms flash and 300ms roll | 300ms digit roll |
| Ease-out | `(0,0,0.58,1)` and `(0.16,1,0.3,1)` | `(0,0,0.58,1)` |
| 3D misregistration | 1px and 2 to 3px | 2px |
| 3D dither cell | 6px and 3px | 6 CSS px times DPR |
| Focus ring colour | navy and deep | navy, paper in dark |
| Target gap | 8px and 12px | 8px floor, 12px coarse |
| Red usage | "only for destructive confirms" and errors, stale banner | Failures (Down, Stale banner, errors) and destructive actions, as a fill with navy text |
| Live rows cap | 50 and 12 | 12 (8 on phones) |
| 3D package | same package or separate | Same package since 2026-12-10: the `./three` and `./three/support` exports, three as an optional peer dependency (was separate, `@datacrusade1999/riso-tape-3d`) |
| Section gap | 56, 40, 64 | 56 desktop up to 1439px, 64 from 1440, 72 from 1680 (proposed), 40 mobile |
| Sixtyfour minimum | 18 on the board | 20 static, 40 animated |
| Display face floor | B7 rule 1 says 40px; B6 previews draw Climate Crisis and Sixtyfour at 24 to 36px | 40px, except the Sixtyfour readout at 20px; some faces start higher (2.6) |
| Primary button | B4 navy fill with blue shadow; B5L deep fill with navy shadow | B4 is Primary; B5L's fill is kept as the Deep variant until the board is redrawn |
| Chart role | B5L `role="img"`; keyboard navigation needs a focusable group | `role="group"` with a summary label and an accessible table |
| Status badge size | B4 chip 14px; B5L status chip 18px | Chip 14px for tags, badge 18px for status |
| Dark row separator | Blue on the Night ground is 3.06:1 | Sky-mid for dotted rules, blue for 3px rules |

## 13. Bands theme (owner, 2026-12-12, boards B16 to B20, S4 to S6)

Bands is riso-tape's second theme: loud, warm and charming where Overprint is quiet and printed. It is built to be clicked: launches, onboarding, celebrations, drops, toasts and friendly errors (Showcase S4 to S6). Overprint stays the better choice for long reading, dense dashboards and print (S1 to S3). A site picks one theme per page, or uses Bands for marketing moments inside a Overprint product.

Bands is in the tokens (#192): the `band` primitives and the `color.bands` roles, which `tokens.css` emits as `[data-theme="bands"]` under the same `--rt-color-*` names as Overprint's light roles. Its grounds are in `grounds.css` (#193); its status badges and the `Panel` are built (#194); the call to action and its loading are built (#195). The contrast table below is gated (`contrast-pairs.json`, ids prefixed `bands:`).

### 13.1 Palette

The five band inks, plus navy and paper from Overprint:

| Colour | Hex | Role |
|---|---|---|
| Neon teal | `#03CEA4` | OK status (fill, navy word), bands, shadows |
| Gold | `#EAC435` | Stickers, highlights, bands, shadows |
| Coral | `#FB4D3D` | Failures and destructive actions (fill, navy word), bands, shadows |
| Magenta | `#CA1551` | Bands, shadows, underlines; paper text on it only in fills |
| Nile blue | `#345995` | Links and rules on paper, fills with paper text |
| Navy | `#1D2340` | All body text, borders, primary outline |
| Paper | `#F1F2EE` | Panels and cards |

The Aurora ground adds bubblegum `#FF7AC6`, peach `#FFB38A`, tangerine `#FF9A3C`, lilac `#A78BFA`, pale lilac `#D9CCFF` and blush `#FFD1EC`, and Bands uses ultraviolet `#5B21B6` for the hero and primary buttons. The other B20 grounds use lilac-pop `#C3B1FF` and the holo pastels.

Contrast (WCAG 2.x, gated by `npm run contrast`; a test checks every row below has a pair with this ratio):

| Pair | Ratio | Use |
|---|---|---|
| navy on paper | 13.66 | All text on panels |
| navy on teal | 7.59 | OK chips |
| navy on gold | 9.11 | Stickers, countdown tiles |
| navy on coral | 4.56 | Failure fills: 18px bold and up, or short words |
| navy on bubblegum | 6.48 | Badges, count bubbles |
| navy on tangerine | 7.27 | Tangerine ground, tags |
| navy on lilac | 5.65 | The darkest Aurora blob (`#A78BFA`), so the Aurora floor |
| navy on pale lilac | 10.27 | Aurora base |
| navy on lilac pop | 8.09 | Lilac pop ground |
| navy on blush | 11.40 | Selected row |
| navy on holo lilac | 11.12 | Holo sheen ground, its darkest pastel (`#E5D4FF`) |
| paper on ultraviolet | 7.99 | Hero, primary buttons |
| gold on ultraviolet | 5.32 | Non-text: the cassette's strokes on its ultraviolet shell |
| ultraviolet on bubblegum | 3.79 | Non-text: the cassette's ultraviolet tape on its bubblegum shell |
| paper on nile | 6.21 | Nile fills |
| nile on paper | 6.21 | Links and secondary text on panels |
| paper on magenta | 5.00 | Magenta fills only |
| teal on nile night | 7.30 | Links on the Nile night cut (`#172843`) |
| navy on magenta | 2.73 | Banned |
| navy on nile | 2.20 | Banned |
| paper on teal | 1.80 | Banned |

Roles (`color.bands`, the same names as `color.light`): page, raised and sunk surfaces stay paper (content sits on panels; dim disabled text is only 4.17 on pale lilac); text navy, secondary Nile, disabled dim; links Nile, hover navy, magenta hover underline; borders navy, rules and row separators Nile; primary fill ultraviolet and secondary Nile, both with paper text; shadows bubblegum (primary), ultraviolet (secondary) and teal (confirm); selected row blush with an ultraviolet bar; state OK and Live teal, Down and danger coral (navy word), info ultraviolet; `overprint` ultraviolet. Secondary text, the confirm shadow and the selected-row colours were confirmed on B21 (owner, 2026-12-12).

### 13.2 Grounds

- **Aurora mesh** (B20, the default for Bands screens): soft radial blobs of bubblegum, peach, tangerine and lilac over pale lilac. Navy text sits on it directly (5.65 at worst); every block of content sits on a paper panel.
- Opt-in grounds (B20): Lilac pop (lilac with a navy dot screen and band bursts in two corners), Tangerine, Ultraviolet (paper text on it), Holo sheen (pastel holographic gradient with glitter dots), Full-band stripes (the five bands as diagonal stripes; header and footer ride on paper strips so no text sits on a stripe).
- Palette cuts (B16, B17): Full bands, Nile night and Band rule, with their variants (steep, tape stripes, registered, chevron; right stripe, bottom stripe, corner burst, pinstripes; frame, stacked shadow, segmented, heading underline), chosen by context.
- Rejected for Bands screens (owner, 2026-12-12): a gold-tint ground ("simplistic"), Nile night as the page ground (reads as black), Nile blue, neon teal and magenta as page grounds.

In code (#193) each is a `data-rt-ground` value in `css/grounds.css`, drawn from the band tokens: `aurora`, `lilac-pop`, `tangerine`, `ultraviolet`, `holo` and `stripes` (`stripes` is label-only: words go in a `[data-rt-ground-label]`). A Bands page sets `data-theme="bands"` on the root and `data-rt-ground="aurora"` on the page; Aurora is not applied by the theme on its own. Links on the light grounds are navy (Nile fails on lilac, 2.56); on Ultraviolet text, links and borders are paper. The band bursts in the corners of Lilac pop, Tangerine and Ultraviolet are decoration that fails under any text colour (ultraviolet under navy is 1.7:1), so nothing readable sits in those corners: inset the content or put it on a paper panel. The palette cuts (B16, B17) are not grounds and are not built.

These grounds are the sanctioned gradients in Bands. Text never sits on a band stripe or on a gradient edge it has not been checked against; it sits on navy-safe colour or on a paper panel.

### 13.3 Rules that differ from Overprint

| Overprint rule | In Bands |
|---|---|
| Two inks, blue and pink | Five band inks plus the Aurora colours (13.1) |
| Cool paper ground | Aurora mesh by default; paper is the panel colour |
| No green | Neon teal is OK: a teal fill with a navy word and a tick |
| Red only for failures | Coral only for failures and destructive actions when it carries words (fill, navy word, triangle or square). As a band, stripe or shadow layer it is decoration |
| Pink never carries text | Magenta carries paper text only as a fill (5.00); bubblegum carries navy text (6.48). No colour is used as text on paper except navy and Nile blue |
| No gradient washes | The Bands grounds in 13.2 are allowed, behind panels |
| Single hard shadow | Stacked hard shadows, two layers: panels bubblegum then ultraviolet, calls to action coral then teal. Never more than two layers ("not trippy") |

Unchanged in Bands: a word and a shape on every status (Down a square, danger a triangle, Cached dashed, Stale dotted), no blur or glow, display faces only at 40px and up, every animation with a reduced-motion form, the reels as the one rotating loader, no emoji, no middle-dot meta strings, no tracked all-caps labels, contrast 4.5:1 for text.

### 13.4 Components

- **Call to action (B18).** Lift and press: ultraviolet fill (or magenta), paper text, 3px navy border, shadow `4px 4px 0 coral, 8px 8px 0 teal`; hover lifts 2px and grows the shadow to 6 and 12; press moves 4px and drops the shadow. Optional **sticker**: a gold pill with navy text, tilted 9 degrees, that wiggles twice on hover (still under reduced motion). The other B18 looks (idle nudge, sheen, band slide with blended colours on hover, arrow, colour cycle, split) ship as opt-in.
- **Loading (B19).** Progress fill with the sticker waiting: the button becomes a bar that fills with the bands while a percentage counts up and the sticker stays on its corner. Under reduced motion it shows a still 62% fill. The whole run: rest, pressed, loading, done ("You're in" with a tick), failed (coral fill, navy text, triangle).
- **Panels.** Paper, 3px navy border, 10 to 14px radius, the two-layer bubblegum and ultraviolet shadow. Dialogs and the command bar cast the same two layers (owner, 2026-12-22, board B24). Opt-in (B21): one ultraviolet layer for dense dashboards, navy for a panel nested in a panel.
- **Data, dots and rules (owner, 2026-12-22, board B29; #341).** The first data ink is ultraviolet (7.99:1 on paper) and the second bubblegum, printed flat: overprinted, it would be lost in the first (3.79:1 between them). Dots, dotted rules, table rules and skeletons are Nile, and an inked table head is ultraviolet with paper words. Light Bands prints no Overprint blue anywhere, which `shadows.spec.ts` checks on every component story.
- **Buttons (B21).** Primary ultraviolet with paper text and a bubblegum shadow; secondary Nile with a navy shadow; outline navy; ghost a dotted Nile border; danger coral with a navy word and triangle; disabled dashed dim. Loading defaults to the **band-fill bar** (the five bands fill along the bottom edge; a still 62% under reduced motion); steps (teal, gold, coral squares) and the reels are opt-in.
- **Fields and rows (B21).** Helper text Nile; an error is a coral shadow on the field and a coral label with a navy triangle, never coral text; selected row blush with an ultraviolet bar, rows ruled in dotted Nile.
- **Switch (B23 Bands, Picked 2026-12-12).** Default, the sticker knob: a 68 by 34 track (10px radius, 3px navy border) with a 22px gold knob (6px radius, 2px navy border); on is ultraviolet with a `4px 4px` bubblegum shadow and the knob tilts -8 degrees as it slides; the word beside it as in Overprint. Opt-in A: the word in an ultraviolet pill with a bubblegum shadow. Opt-in B: the glyph knob on a Nile track with a navy shadow. Teal stays for OK status, so a switch never uses it. Reduced motion: no slide or tilt.
- **Select (B23 Bands, Picked 2026-12-12).** The trigger takes a 3px navy border, a 10px radius and a bubblegum hover shadow; the list is a panel with the two-layer shadow; the active row is ultraviolet with paper text (7.99:1). Opt-in A: the blush tint and an ultraviolet bar.
- **Status.** As Overprint's StatusBadge, recoloured: Live teal fill with navy word and tick, Down coral fill with navy word and square, Paused Nile outline, Stale dotted navy, Cached dashed Nile. Opt-in (B21): the sticker form, each badge tilted a few degrees with a hard shadow, for launch and onboarding pages, still under reduced motion. Chips: selected filter ultraviolet with paper word and tick, count bubble bubblegum.
- **Moments (S5, S6).** Stepper of band segments, filter chips (selected: ultraviolet fill, paper text, tick), confetti in band colours (still under reduced motion), badge stickers, countdown tiles on gold, toasts with a coloured tab and a glyph (teal tick, coral triangle, ultraviolet info), a notification count on bubblegum.

### 13.5 Tokens and code

Built (#192): the `band` primitives, the `color.bands` roles as `[data-theme="bands"]`, the gated contrast table in 13.1, and `check-css-vars.mjs`'s green check scoped to Overprint (it skips `--rt-band-*` and the bands block). Grounds built (#193). Status badges and panels built (#194): `color.*.state.on-ok` is the word on the OK fill, `component.badge.live-*` and `down-*` alias the state roles so the theme sets them, `shadow.stacked` is the two-layer shadow, and `Panel` takes it under Bands. Built (#195): `CallToAction` with every B18 look (lift the default), the sticker and the B19 run (`state`, `progress`), and `Button`'s band-fill bar under Bands, all drawn as solid band segments (component CSS bans gradients). The Storybook theme switch is built (#196). A theme on one section keeps to that section: a part takes the shapes of its nearest theme, up to three themes deep (#337).

### 13.6 Bands after dark (owner, 2026-12-22, boards N6 and N8, #333)

`data-theme="bands" data-scheme="dark"`, on `<html>` or on any section. The band inks stay; the paper under them turns to ultraviolet night: page `#2A0D61`, panels `#3D1785`, wells (charts, fields, code) `#1C0943`. Like every dark form it is on only where a site asks for it, and `data-theme="bands"` on its own turns a section of a dark page back.

- **Aurora night** is the default ground: `data-rt-ground="aurora"` turns to it with the scheme. Its glows (magenta `#701354`, ultraviolet `#4C1B9C`, Nile `#1F3B7C`) are calmer than the board's first draft, because words sit straight on them. The other Bands grounds keep their own colours, so a section with one of them on a dark page also takes `data-theme="bands"`.
- **Words** are paper, secondary words pale lilac, links gold with a bubblegum hover underline. These two carry words only here.
- **Buttons:** primary is bubblegum with a navy word and a gold shadow; Deploy is lilac with a paper edge and a bubblegum shadow; Delete is an outline with a coral edge, shadow and triangle. The ghost button (Cancel) has an ultraviolet fill in a dotted lilac edge, solid under the pointer, because bare words sank into the page (owner, 2026-12-22); it still has no shadow.
- **Panels** keep two layers, bubblegum then lilac; dialogs and the command bar cast one 8px lilac layer. Data prints lilac, then gold. The call to action keeps its coral and teal layers and its gold sticker.
- **Status** keeps 13.4's fills: teal is OK, coral is failure, each with a navy word and a shape.

| Words | Night | Panel | Well | Magenta glow | Violet glow | Nile glow | Use |
|---|---|---|---|---|---|---|---|
| paper | 14.06 | 11.25 | 15.97 | 9.78 | 9.61 | 9.46 | Text |
| pale lilac | 10.56 | 8.45 | 12.00 | 7.35 | 7.22 | 7.10 | Secondary text |
| night dim | 7.28 | 5.83 | 8.27 | 5.07 | 4.98 | 4.90 | Disabled words, placeholders |
| gold | 9.37 | 7.50 | 10.64 | 6.52 | 6.40 | 6.30 | Links |

| Pair | Ratio | Use |
|---|---|---|
| navy on lilac fill | 5.65 | Secondary fills, the inked table head |
| navy on bubblegum fill | 6.48 | Primary fills |
| lilac on the night panel | 4.65 | Paused and Cached edges, row rules, info |
| ultraviolet on blush | 6.67 | Non-text: the selected row's bar |
| lilac on the night well | 6.60 | Non-text: the first data series |
| gold on the night well (data) | 10.64 | Non-text: the second data series |
| coral on the night panel | 3.75 | Non-text: the edge and mark of a destructive button |
| coral on the Nile glow | 3.15 | Non-text: the same edge on Aurora's brightest spot |
| paper on the magenta row bar | 5.00 | Tracklist row under the pointer |
| paper on ultraviolet | 7.99 | Ghost buttons |
| lilac on ultraviolet | 3.30 | Non-text: a ghost button's edge |

**Other backgrounds (opt-in, boards N6 and N11).** `data-rt-night` beside `data-scheme="dark"`. Each is a flat page: the Aurora glows belong to Aurora night, so leave `data-rt-ground="aurora"` off. On Abyssal teal, Pine velvet, Carnival vermilion and Crimson vinyl the page is close in hue to an OK or a failure fill, so there the word and the shape carry the status, as they must everywhere (13.4).

| `data-rt-night` | Page | Panel | Well | paper on panel | pale lilac on panel | gold on panel | night dim on panel | lilac on panel | coral on panel |
|---|---|---|---|---|---|---|---|---|---|
| `ultraviolet` | `#2E0F6B` | `#43198F` | `#1F0A4A` | 10.53 | 7.91 | 7.01 | 5.45 | 4.35 | 3.51 |
| `berry` | `#4A0D3F` | `#661A58` | `#330829` | 10.08 | 7.57 | 6.71 | 5.22 | 4.16 | 3.36 |
| `violet-blue` | `#1D1670` | `#2C2394` | `#13104A` | 10.52 | 7.90 | 7.01 | 5.45 | 4.35 | 3.51 |
| `club-fuchsia` | `#69084E` | `#7A0B5B` | `#4A0536` | 9.22 | 6.92 | 6.14 | 4.78 | 3.81 | 3.07 |
| `strobe-blue` | `#061AA3` | `#0A24C2` | `#04106E` | 9.14 | 6.86 | 6.09 | 4.73 | 3.77 | 3.05 |
| `arcade-cobalt` | `#0E2B5E` | `#153B7D` | `#091C3E` | 9.56 | 7.18 | 6.37 | 4.95 | 3.95 | 3.19 |
| `abyssal-teal` | `#0A3638` | `#0E4548` | `#062426` | 9.51 | 7.15 | 6.34 | 4.93 | 3.93 | 3.17 |
| `pine-velvet` | `#082A20` | `#123A2F` | `#041911` | 11.17 | 8.39 | 7.44 | 5.79 | 4.62 | 3.73 |
| `acid-chartreuse` | `#293805` | `#344607` | `#1A2403` | 9.22 | 6.93 | 6.15 | 4.78 | 3.81 | 3.08 |
| `cassette-amber` | `#38240A` | `#4D320F` | `#261806` | 10.50 | 7.89 | 7.00 | 5.44 | 4.34 | 3.50 |
| `carnival-vermilion` | `#631A07` | `#782109` | `#421004` | 9.24 | 6.95 | 6.16 | 4.79 | 3.82 | 3.08 |
| `crimson-vinyl` | `#450D19` | `#5E1323` | `#2E0810` | 11.72 | 8.81 | 7.81 | 6.07 | 4.84 | 3.91 |

**Other ghost buttons (opt-in):** `data-rt-night-ghost="dots"` on the same element keeps only the dotted edge, `"fill"` only the ultraviolet fill. Both turn to a solid lilac edge under the pointer.

### 13.7 Bands in 3D (owner, 2026-12-23, board B33, #412)

Two three.js scenes, built in the 3D showcase (`playground/bands/index.html`) on made-up data. The gate, the fallbacks and the budget are section 4.1's, and the scenes belong to the consuming app (10.1).

- **The cut word:** a short word cut from five layers of card (teal, gold, coral, magenta, Nile, front to back) behind a paper face, each layer edged in the border colour. It stands turned 30° and pitched 18°, sways on the `tilt` token and leans up to 6° towards the pointer.
- **Disc piles:** a live number for each of up to five groups as a pile of discs, one band colour a group and a fixed amount a disc. A new disc drops into place in 220ms; under reduced motion nothing falls. They are decorative: names stand under the piles and a table beside them holds every number.

Shade is printed in navy dots, light enough that the bands stay themselves. The band colours carry no meaning here (13.3). Flat versions are the same drawings as SVG in the same place.

## 14. Gazette theme (owner, 2026-12-13, boards G1 and G5 to G9)

Gazette is riso-tape's third theme, for data-heavy pages and research tools: results, tables, maps and the people and places behind them. The chrome stays out of the data's way (one paper stock, one carbon ink, one link colour), and eight data inks carry identity. Overprint stays the better choice for long reading, calm dashboards and print, and Bands for launches and celebration. Gazette is opt-in, like Bands, and a site picks one theme per page.

Built so far: the chrome tokens, roles and contrast gate (#260), the two grounds (#262), the shared data inks, ramps and screens (#261), riso-tape's existing components under Gazette with Gazette in Storybook's Theme toolbar (#265), the chart motion (#264), and Legend, Swatch and PatternDefs (#267); the rest is tracked in #257. Its boards G1 and G5 to G9 are in `design/canvas/`, drawn on the real 2024 election results; its experiments stay on the private canvas. Its dark form is 14.10.

### 14.1 Palette and roles

| Colour | Hex | Role |
|---|---|---|
| Spearmint | `#A6F0C6` | The page ground (14.2) |
| Lilac | `#E6DDF8` | The highlighted row, and an opt-in page (14.2) |
| Raised | `#F7F5EF` | Panels, tables, map panels, cards; the label colour on the dark inks |
| Sunk | `#E3DFD5` | Quiet bands, inset rows, row hover |
| Carbon | `#1F1D1A` | Text, borders, rules, the primary fill, the hard shadow, and the inverse surface of small parts such as tooltips |
| Graphite | `#4A463F` | Secondary text, source lines, dotted row rules |
| Dim | `#645F56` | Disabled and placeholder text only |
| Press blue | `#1E4E8C` | Links, always underlined; the focus ring; never a data colour |
| Red | `#F56A76` | Failure fill with a carbon word and a triangle: riso-tape's own red (`ink.red`), lighter than any data red |
| Pink | `#FF48B0` | The current-page underline, the misregistration ghost, the live dot beside its word (`ink.pink`). Never text, never a data mark |
| Rani | `#FF6EC4` | The pink end of the split-fountain hero (14.2); grounds only |
| Aqua | `#5FD3C8` | The aqua end of the split-fountain hero; grounds only |

Newsprint `#EEEBE3` was G1's page ground; the owner replaced it with lilac on 2026-12-13, and lilac with spearmint on 2026-12-23 (board N12, #377). G1 and G5 to G9 are drawn on lilac.

Contrast (WCAG 2.x, gated by `npm run contrast`; a test checks every row below has a `gazette:` pair with this ratio, and that the banned rows are not gated):

| Pair | Ratio | Use |
|---|---|---|
| carbon on spearmint | 12.73 | Text on the page |
| graphite on spearmint | 7.10 | Secondary text on the page |
| dim on spearmint | 4.80 | Disabled text on the page |
| press blue on spearmint | 6.30 | Links on the page |
| carbon on raised | 15.42 | Text on panels, tables and cards |
| graphite on raised | 8.60 | Secondary text and source lines on panels |
| dim on raised | 5.81 | Disabled and placeholder text on panels |
| press blue on raised | 7.63 | Links and the focus ring on panels |
| carbon on sunk | 12.64 | Text in quiet bands, inset rows and row hover |
| graphite on sunk | 7.05 | Secondary text in quiet bands |
| dim on sunk | 4.76 | Disabled text: its floor |
| press blue on sunk | 6.25 | Links in quiet bands |
| raised on carbon | 15.42 | The primary fill, tooltips |
| raised on graphite | 8.60 | The secondary fill (a default, below) |
| carbon on red | 5.77 | Failure fills, with a triangle |
| carbon on rani | 6.63 | Text and links on the split fountain: its lowest point, the pink end |
| carbon on aqua | 9.32 | Text and links at the split fountain's aqua end |
| graphite on rani | 3.70 | Banned: no secondary text on the split fountain |
| press blue on rani | 3.28 | Banned: no press-blue links on the split fountain |
| pink on spearmint | 2.34 | Banned as text: the current-page underline, the ghost and the live dot only, each beside a word |

Roles (`color.gazette`, `[data-theme="gazette"]`, the same names as `color.light`): the page is spearmint (`surface.page` follows the `gazette` ground, so the page colour is set in one token) and every block of content sits on raised paper; text carbon, secondary graphite, disabled dim; links press blue; borders carbon; the rule under a table head 3px carbon; row separators 2px dotted graphite; the primary button carbon with a press-blue shadow (the one shadow that is not carbon); the confirm shadow press blue (done toasts, the switched-on switch); destructive the red fill with a carbon word and a triangle; focus a press-blue ring; the highlighted row lilac with a carbon bar; `state.live` press blue for live accents such as chart bars (the live dot itself stays pink); a selected filter fills carbon and gains a tick. Under Gazette, `grounds.css` also points the default ground and every `[data-rt-ground-label]` at raised paper with these inks, not Overprint's paper and navy.

Defaults no board set, open for the owner's review (#260): link hover carbon with a carbon underline; the secondary fill graphite with raised text (Button's `deep` variant; its `secondary` variant is G5's raised paper with a carbon border, #265); `state.ok` a carbon fill with a raised word, as Overprint's navy OK chip (G5 draws Final as an outline chip with a carbon square); `overprint` carbon.

Shadows mark what you can press or what floats: buttons, link cards, dialogs, toasts and the command bar keep riso-tape's 4px hard shadow: carbon by default, press blue under the carbon primary button; toasts carbon or press blue, never pink. Data is flat and framed: tables, maps and charts get a 2px carbon frame and no shadow.

### 14.2 Grounds

- **Page:** spearmint `#A6F0C6` (owner, 2026-12-23, board N12; lilac before that), `data-rt-ground="gazette"`. Content sits on raised paper panels. `data-rt-page` on the element with the theme asks for another page (below). For a colour of your own, set `--rt-ground-gazette-surface` there: the Gazette `surface.page` role follows it.
- **Hero:** the split fountain, `data-rt-ground="split-fountain"`, `linear-gradient(in oklab 120deg, #FF6EC4, #F7F5EF, #5FD3C8)`: rani pink to raised paper to aqua. On a page with a gradient ground there are no carbon banners: the header and the nameplate sit on the gradient. A call to action may sit on it. Text on it, sampled along the OKLab mix: carbon is lowest at the pink end, 6.63, so text and links on the fountain are carbon; graphite (3.70) and press blue (3.28) fail there, so no secondary text and no blue links on it (14.1).
- **Gradients** go on grounds only, never on data marks.
- **The ground rule:** a ground stays off every ink hue, and a dark band stays at least 12 (OKLab ×100) from every ink. A light page is at least 5.8° of hue from every ink (spearmint is 11° from the green ink; lilac is the nearest, 5.9° from violet), and a dark page at least 7 from every ink (night lilac is the nearest, 7.1; banknote emerald is 14.8). `test/data-inks.test.mjs` checks both.

**Other pages (opt-in, board N12, #377).** `data-rt-page` names a light page, and in the dark (14.10) the page that goes with it, so a site keeps its pair when it switches. The ratios are on the page itself; panels, tables and inks do not change.

| `data-rt-page` | Page | carbon | graphite | dim | press blue | In the dark |
|---|---|---|---|---|---|---|
| `lilac` | `#E6DDF8` | 12.86 | 7.17 | 4.85 | 6.36 | `night-lilac` |
| `citron` | `#DDF272` | 13.63 | 7.60 | 5.14 | 6.74 | `brass-ledger` |
| `blueprint-aqua` | `#A3E8F7` | 12.37 | 6.90 | 4.66 | 6.12 | `prussian-ledger` |
| `tangerine` | `#FFD3A3` | 12.09 | 6.74 | 4.56 | 5.98 | `mahogany-folio` |
| `orchid-stamp` | `#FBCBFF` | 12.08 | 6.74 | 4.55 | 5.98 | `aubergine-file` |
| `peony` | `#FFD1E5` | 12.41 | 6.92 | 4.68 | 6.14 | `carmine-archive` |
| `pistachio` | `#E2F4C9` | 14.43 | 8.05 | 5.44 | 7.14 | the default |

### 14.3 Data inks (shared by all three themes)

The eight inks are one data layer that every theme can use (owner, 2026-12-13), so an Overprint or a Bands page can show the same groups. riso-tape ships numbered slots, used in this fixed order and never cycled; which group gets which slot is the app's choice, so real-world colours stay recognisable.

| Slot | Ink | Hex | Label ink on it |
|---|---|---|---|
| 1 | Saffron | `#EA630C` | carbon 5.04 |
| 2 | Sky | `#37A8EC` | carbon 6.39 |
| 3 | Red | `#A52836` | raised 6.51 |
| 4 | Green | `#519D5E` | carbon 5.07 |
| 5 | Yellow | `#E9C852` | carbon 10.29 |
| 6 | Maroon | `#5B161A` | raised 12.23 |
| 7 | Indigo | `#19356B` | raised 10.93 |
| 8 | Violet | `#5D09B7` | raised 8.80 |

The label inks are carbon and raised paper in every theme (owner, 2026-12-14): the data layer brings its own, so a label reads the same on an Overprint, Bands or Gazette page. Navy and paper would fail on margin steps 2 and 3 (4.49 and 4.43). Tokens: `data.ink.*` in slot order, used through the `color.*.data` roles (`--rt-color-data-cat-1` to `-8` and `--rt-color-data-on-cat-1` to `-8`) in the light, Bands and Gazette role sets. Dark pages have no data roles of their own: they keep their data on a light sheet (14.10).

- **Inks are for data.** They never carry text (values, labels and legends stay carbon, or the label ink on a fill), and they never carry status, so a data red and the failure red never stand for the same thing. Charts that are not about groups (turnout, totals, time) use press blue and graphite.
- **Every series has a word.** Two or more series get a legend or direct labels; change uses a triangle and a number, never colour alone.
- **Checked, not guessed.** Worst of the 28 ink pairs: 9.2 with red-green colour blindness (target 8) and 17.2 with full colour vision (floor 15); saffron and green are the closest pair. A test recomputes these from the tokens (OKLab distance ×100; protan and deutan simulated by Machado, Oliveira and Fernandes 2009 at full severity, the lower counting) and fails if an ink moves onto another (`scripts/ink-separation.mjs`).
- **Fails on purpose.** Yellow is too light, and maroon, indigo and violet too dark, for the validator's lightness band; yellow, sky, saffron and green sit under 3:1 on a light ground. They stay so real-world colours stay true. So every filled shape gets a paper outline, a label or a table row: nobody relies on the fill alone.
- **Screens mark sub-groups, never new identities.** Each ink has a hatch (45° and 135°, 1.8px lines at a 4px pitch), a cross (both hatches) and a dot screen (4px pitch, dots of 1.25px radius); the `pattern` tokens hold these values. A screen shares the label and legend of its family, the two alliance hatches run in opposite directions, and marks under 12px use solids only. Screens do not separate inks on their own: averaged over a mark, a red hatch and a maroon hatch are almost the same to a colour-blind reader (0.6).
- **Past eight groups, the rest fold into Other**, drawn in carbon dots of 1px radius at a 4px pitch on raised paper (at least 14.3 from every solid, with full colour vision and red-green colour blindness, averaged over the mark; tested). No ninth ink is generated.
- **Margin (sequential):** carbon at five densities, `#ADA699`, `#918A7E`, `#756F65`, `#5A554D`, `#3E3A35` (`data.margin.1` to `5`, roles `margin-1` to `5`), each step with its word.
- **Swing (diverging):** teal `#0B6A6E`, `#5FB0B3`, grey `#D8D3C8`, `#D39A62`, umber `#704014` (`data.swing.1` to `5`, roles `swing-1` to `5`). The poles are 11.9 apart with red-green colour blindness and the inner steps 10.9; each step carries its word and the sides carry triangles.
- Neither ramp shares a hue with the inks, and neither appears on the same map as group fills.

Label inks on the data fills (WCAG 2.x, gated by `npm run contrast` as `data:` pairs; a test checks every row below has its pair, and that every fill role in every shipped theme has a gated label ink):

| Pair | Ratio | Use |
|---|---|---|
| carbon on saffron | 5.04 | Slot 1 |
| carbon on sky | 6.39 | Slot 2 |
| raised on red | 6.51 | Slot 3 |
| carbon on green | 5.07 | Slot 4 |
| carbon on yellow | 10.29 | Slot 5 |
| raised on maroon | 12.23 | Slot 6 |
| raised on indigo | 10.93 | Slot 7 |
| raised on violet | 8.80 | Slot 8 |
| carbon on margin 1 | 6.96 | Margin step 1 |
| carbon on margin 2 | 4.92 | Margin step 2 |
| raised on margin 3 | 4.57 | Margin step 3 |
| raised on margin 4 | 6.78 | Margin step 4 |
| raised on margin 5 | 10.35 | Margin step 5 |
| raised on swing 1 | 5.84 | Swing step 1 |
| carbon on swing 2 | 6.68 | Swing step 2 |
| carbon on swing 3 | 11.27 | Swing step 3 |
| carbon on swing 4 | 6.86 | Swing step 4 |
| raised on swing 5 | 7.92 | Swing step 5 |

### 14.4 Type

- No new faces for Latin text. Headlines stay Bricolage 800 condensed; names of people and places are Bricolage 700, never a display face.
- **Nameplate:** Grenze Gotisch, at 40px and up, for the nameplate only.
- **Indian scripts:** Anek, which covers nine Indian scripts with the same width axis as Bricolage, so condensed headings match across scripts (Anek Devanagari, Bangla, Tamil, Telugu, Gujarati and the rest), at 600 for names. Noto Nastaliq Urdu and Noto Sans Ol Chiki cover what Anek lacks. The stack is set per `lang`; digits stay Bricolage.
- **Numbers** are tabular and lining, so columns line up; Indian digit grouping in every language (12,34,567), and lakh and crore spelled out in sentences.
- **Metadata** (source, counted at, data version): Bricolage 16px in graphite; 14px only on chips and timestamps. No monospace except codes and IDs.

**Built (#263).** One CSS file per script under `css/fonts/`, holding only that script's letters, so Latin and digits stay Bricolage. Every face is in the text stack after Bricolage, in every theme, and a page fetches one only when it has text in it. On a page in a script's language (`lang` on `<html>`) that face comes first among them, because marks such as the danda belong to several scripts and would fetch a second face. Each Anek face has two files: `anek-<script>.css` with weights alone (32 to 258 KB) and `anek-<script>-wdth.css` with the width axis for condensed headings (76 to 726 KB). Noto Nastaliq Urdu is 239 KB, Noto Sans Ol Chiki 15 KB. Nastaliq needs a line height of about 2.2. The display faces cover no Indian script, so headings in one take the text face.

### 14.5 Rules that differ from Overprint

| Overprint rule | In Gazette |
|---|---|
| Two inks, blue and pink | Carbon chrome and press-blue links; eight data inks for data only (14.3) |
| Cool paper ground | Spearmint page, split-fountain hero, raised paper panels (14.2) |
| No green | Green is a data ink; status never uses an ink |
| Red only for failures | Failures keep the red fill with a carbon word and a triangle; the red data ink never carries status |
| No teal | Teal is only the swing ramp's pole |
| No gradient washes | The split fountain, on grounds only, never on data marks |
| Hard offset shadows by role, panels included (2.8) | Data (tables, maps, charts) is flat and framed; only what you press or what floats casts the 4px hard shadow (carbon, or press blue under the carbon primary) |
| Chart bars do not animate; no scroll-triggered reveals (5) | Lifted for charts only (14.6) |

Unchanged in Gazette: a word and a shape on every status (Final, Provisional, Could not load, Stale), pink never carries text, no blur or glow, display faces only at 40px and up, every animation with a reduced-motion form, no emoji, no middle-dot meta strings, no tracked all-caps labels, 4.5:1 for text. The hairline-rows ban holds (section 8): tables keep 2px dotted rows. There is no compact table density: tables keep riso-tape's row size (owner, 2026-12-13).

### 14.6 Motion

Gazette lets data move, once: when a chart first appears, or when its data changes. Two section 5 rules are lifted for Gazette charts only (owner, 2026-12-13):

- "Chart bars do not animate": bars, dots and lines build once, the first time the chart is on screen.
- "No scroll-triggered reveals": only for charts, only once, and the numbers are in the HTML before they move.

| Token | Value | Use |
|---|---|---|
| `grow` | 600ms ease-out, 40ms stagger | Bars grow from the baseline |
| `digit-roll` | 300ms ease-out (section 5) | Numbers count |
| `fill` | 900ms, left to right | Unit grids fill |
| `draw` | 800ms ease-out | Lines draw |
| `tween` | 400ms | Marks move to new values when the data set changes, instead of cutting |
| `pulse`, `row-in` | 1.6s, 420ms (section 5) | Live dots and new rows |

`grow`, `fill`, `draw` and `tween` are Gazette's (board G9), the `motion.duration` tokens of those names (#264); the stagger is section 5's `motion.stagger.step`, for at most `stagger.max-items` marks, and the others are section 5's too. Kept as they are: nothing bounces; page and section changes are plain cuts; the live tick (500ms on desktop, 1s on phones) and at most one pulse per 500ms.

Reduced motion: everything lands in its final state at once (final numbers, never zeros), live dots stop pulsing and stay solid, rows batch every 5s without sliding, a change of data set is a plain cut, and 3D gives way to its flat version (14.7). Print does the same, so a chart the reader never scrolled to is still on the page.

How it is built (#264): the server HTML is always the final chart, with every number in it. A chart's root takes an internal hook, `useBuildOnce`, which holds its marks at their start once it mounts off screen (`data-rt-build="wait"`) and plays them the first time it is on screen (`"run"`); a chart already on screen in the server HTML is not built again (`"done"`). Each mark names its motion: `data-rt-motion="grow-x"`, `"grow-y"`, `"fill"` (with `--_at`, 0 to 1, its place in the fill) or `"draw"` (on the box around the lines, which appear from left to right), and `--_order` for the stagger. A change of data moves `flex-grow`, sizes, the inline start and `transform` over `tween`. All of it is in `styles/data-motion.css`, under `:where([data-theme="gazette"])` and `prefers-reduced-motion: no-preference`, and `data-reduce-motion="true"` turns it off: under every other theme, and under reduced motion, nothing moves. A test checks those scopes in the CSS, and the Storybook page "Foundations/Data motion" checks them in Chromium.

### 14.7 3D

Two three.js scenes restate the results on desktop (owner, 2026-12-13: both stay):

- **The hemicycle:** every seat as a short disc on tiered rows, swaying on the `tilt` token (10s). It sways 6° and leans up to 6° towards the pointer.
- **Region towers:** the largest regions as prisms, height for seats, ink for the group with most seats; the sides are dot-screened, not shaded, and the towers `rise` once in 600ms. They are decorative: the table beside them is what people read.

Inks are unlit and flat, never shaded, so one group's ink never drifts toward another's. Every number is also in the HTML beside the scene. The gate, the fallbacks and the budget are section 4.1's, unchanged: phones, no WebGL, reduced motion or a failed gate get a flat SVG of the same data in the same place, server-rendered at the same size, with the 3D cross-fading in over 180ms. Under 4.1 and 10.1 the scenes belong to the consuming app; riso-tape provides `RisoMaterial` and `canRender3D`. G9 draws them in CSS: they show the look, not the build.

Built (#271) in the 3D showcase, `playground/gazette/index.html`, on made-up data: `UnitGrid` and a bar list are the flat versions, and tables hold every number. An ally is a ring, as in `UnitGrid`. The majority is a flat line laid over the tiers. The sway, the parallax and the rise are as the owner kept them (2026-12-23). `RisoMaterial` takes the data inks as they are.

### 14.8 Components

**riso-tape's components in Gazette (G5).** Same behaviour and names; Gazette changes the inks, the ground and the voice. Charts (ChartBar, LiveChart) use press blue and graphite, since the inks are for groups. Cards lift on hover by the 2.8 rule. Errors say what happened, on the red fill with carbon text; empty states say what to do next. Phones open their own picker for Select and tick every second, as elsewhere.

Built (#265): the roles recolour every component, and the rules that differ sit in each component's CSS under `:where([data-theme="gazette"])`, as Bands' do. Destructive buttons gain a carbon triangle, disabled ones a dotted border; Panel is flat in a 2px carbon frame, its links and text in the Gazette inks; toasts, dialogs, the command bar and the open Select cast the 4px carbon shadow (Done and the carbon badge error press blue); tooltips are carbon with raised text; LiveChart bars are press blue with the share graphite; tables are framed in 2px carbon, with the 3px carbon head rule, 2px dotted graphite rows and the lilac highlighted row; empty states and the offline bar are dashed carbon. Pink is left only on the live dot, its beat ring and the current-page marks. Where G5 draws nothing, these follow 14.1 and 14.5: the loaders (press blue, raised paper or carbon, by fill), the call to action (one 4px press-blue layer; the band strip press blue and raised paper), the field error bar (carbon), the tracklist hover bar (lilac), the ToolCard header dither (graphite over press blue) and LiveLog's blocked mark (carbon in press blue). Chips, the Live badge and Final keep the `state.ok` and primary-fill defaults (carbon fills), where G5 draws outlines. Link keeps its focus ring in the ground's border ink (carbon), so it holds on the split fountain. `playwright/gazette.spec.ts` opens every story under Gazette at 1440 and 390px: axe with contrast on, no sideways scroll on phones, and no Overprint ink or stray pink painted by any riso-tape part.

**Tables (G7).** The DataTable gains a sticky header, column groups, a totals row, a bar inside a cell, Download and Cite slots and the Indian number formats (14.4), with stacked records on phones. Rows stay 2px dotted at riso-tape's row size.

Built (#266), in every theme and each part on its own: `group` on neighbouring columns gives them a shared header on the sunk surface, with a 2px rule where each group starts; `total` gives the totals row, sunk and 800 under a 3px rule, and the last record on a phone; `stickyHeader` keeps the header in sight with a 4px rule under it in the strong border ink (its cells draw their own borders, since collapsed ones scroll away in Firefox and Safari), and a scroll region with no `maxHeight` stops at 80% of the screen; `maxHeight` caps the scroll region; `actions` is the slot for Download and Cite. `CellBar` is a bar of up to 140 by 12px in the secondary text ink on the sunk surface, at least 2px for anything above zero, beside its number. A cell with no number holds a `NoData` chip. Indian formats need no code of ours: `Intl.NumberFormat("en-IN")` groups them and spells lakh and crore. There is no density setting.

**New components (G6, G8).** Candidates, each checked against 10.1 (props in, no fetching, no names or site copy) before it is built:

- Data primitives: Legend and Swatch, ShareBar (with a majority line), CompareBar (two data sets side by side), DeltaBar (gains and losses), UnitGrid (waffle and hemicycle), RampKey (margin and swing), SmallMultiples, TimeSeries (crosshair and tooltip), and PatternDefs, the SVG screens (14.9).
- Geography and time: SegmentedControl, ShapeMap (flat 2D, shapes passed in, no bundled geography), SourceLine and the no-data mark.
- Likely app-side, built in the consuming app first: a seat search, a candidate card, a winners timeline, an election picker, and the geography trail unless it generalises into a plain breadcrumb.

Every component is drawn with its loading, empty, error and no-data states.

**Built (#312, boards W1 and W1m).** One row of two to five segments in a 3px frame; the current one takes the primary fill and a tick, so it never relies on colour. Two parts share the look: `SegmentedNav` for views with their own page (links, `aria-current="page"`, server-safe) and `SegmentedControl` for how the same content is shown (Radix RadioGroup, arrow keys choose). Both take their name from a visible label, which `labelHidden` hides from sight only. 
**Built (#268 to #270, boards G6 and G8).** `ShareBar`, `CompareBar`, `DeltaBar`, `UnitGrid`, `RampKey`, `SmallMultiples`, `TimeSeries`, `ShapeMap`, `SourceLine` and `NoData`, in every theme. What they share and what the boards left open:

- **Frame:** a `figure` named by its title, then the chart, a note, and "Show as table" (#390, board B32): a `Disclosure` in its link look, level with the figure's edge. `tableControl` offers its button look, or a `SegmentedControl` that puts the table in the chart's place. `LiveChart` has the same part. Loading is a skeleton at the chart's height, an error sits over the last data, and a missing number is said, never drawn as zero.
- **One tab stop** for ShareBar, TimeSeries and ShapeMap: arrows, Home and End move, Escape closes, Enter picks. Only what the keys reach is announced.
- **Narrow form**, by the frame's own width (under 400px), not the screen's: ShareBar moves its labels into a key and its sides over the bar, TimeSeries thins its dates and names its lines in the key alone, ShapeMap gives its place to a ranked list.
- **One scale:** every bar in a CompareBar or DeltaBar gives up the same room for the longest number, so long numbers never bend the comparison. In a DeltaBar that room stops at half a side; when a number needs more, every row puts its number under its bar.
- **Not about groups:** `plain` and `plain-2` are the theme's own two chart inks (press blue and graphite in Gazette).
- **Dark grounds:** every mark and key has a 1px edge in the theme's light ink, because the darkest inks come close to a dark panel.
- **Geography:** ShapeMap takes SVG paths. It bundles no outlines.
- **Server-safe:** RampKey, SourceLine, NoData and CellBar. The rest are client components.

**Built (#267, G6).** `Swatch`: a 16px key, a 14px square with a 2px radius and a 1px border in the theme's strong border ink, filled with a slot's ink solid or under a screen, or with Other's dots; it draws its own screen, needs no PatternDefs, and is decorative (the word beside it names the group). `Legend`: a list of swatches and words, 15px, in a row that wraps (8px by 16px gaps). `PatternDefs`: one hidden, zero-size SVG with, for each slot and the two plain chart inks, a hatch at 45°, a back hatch at 135°, a cross and a dot screen, and Other, each on raised paper; marks take `screenFill(slot, screen, prefix)` as their `style.fill`. The screens' numbers come from the `pattern` tokens (a test ties them), their inks from `color.*.data`, and their paper and Other's dots from the Gazette raised and carbon primitives, the data layer's own paper and ink in every theme (14.3). Legend and PatternDefs are server-safe; Swatch is a client component, for the `useId` behind its screen's id. All three work in every theme.

### 14.9 Tokens and code (#257)

The same shape as Bands, plus the shared data layer:

| Tier | Group | Holds | Output |
|---|---|---|---|
| Primitive | `gazette` | Spearmint and the other pages, lilac, raised, sunk, carbon, graphite, dim, press blue, and rani and aqua for the split fountain (built, #260) | `--rt-gazette-*`, like `band` |
| Primitive | `data` | The eight inks, five margin steps, five swing steps; shared by all three themes (built, #261) | `--rt-data-ink-saffron`, `--rt-data-margin-1` |
| Primitive | `pattern` | Hatch (45° and 135°, 1.8px line, 4px pitch), dots (4px pitch, 1.25px radius), the 1px carbon dots of Other, cross (built, #261) | Dimensions and angles, drawn by the `PatternDefs` and `Swatch` SVG components (built, #267) |
| Primitive | `ground` | `gazette` (the page) and `split-fountain` (the hero) (built, #262) | `data-rt-ground="gazette"`, `"split-fountain"` in `grounds.css` |
| Semantic | `color.gazette` | The usual roles: surfaces, text, links, borders, rules, fills, shadows, focus, state (built, #260) | `[data-theme="gazette"]`, the same `--rt-color-*` names |
| Semantic | `color.*.data` | Slots 1 to 8 with their label inks, margin 1 to 5 and swing 1 to 5, each with its label ink, in the light, Bands and Gazette role sets (built, #261) | `--rt-color-data-cat-1`, `--rt-color-data-on-cat-1` |

- **Contrast gate:** the chrome pairs of the 14.1 table, prefixed `gazette:` (#260), and the label ink on every ink and ramp step, prefixed `data:` (#261), in `contrast-pairs.json`.
- **Checks:** `check-css-vars.mjs`'s no-green check skips the `--rt-gazette-*` primitives and the `[data-theme="gazette"]` block, as #192 did for Bands (#260); the data inks (`--rt-data-*`) get the same scope, since they carry data and never status, and the eight-ink colour-blind check is a test (#261).
- **Hatches** are SVG patterns, because component CSS bans linear gradients (`check-react-dist.mjs`); dots may stay CSS radial gradients, like the dither.
- **Browser floor** (Chrome 111, Safari 16.4, Firefox 128): no `text-wrap: balance` for headlines, no `light-dark()`. Component CSS stays in the `riso-tape.components` layer.
- **Fonts:** the font build ships Latin subsets only today; Gazette needs the Indian script files too (14.4).

### 14.10 Gazette after dark (owner, 2026-12-22, boards N7 and N9, #333; colours from N12, #377)

`data-theme="gazette" data-scheme="dark"`, on `<html>` or on any section. The spearmint page turns to banknote emerald `#06381B`, panels to `#094422`, wells (charts, fields, code) to `#032411`; carbon and raised paper change places. `data-rt-ground="gazette"` turns with it. It is on only where a site asks for it, and `data-theme="gazette"` on its own turns a section of a dark page back.

- **One blue, lifted:** links, the focus ring and secondary fills are light press blue `#A9CDF8`; the live series is `#6EA3E8`, with its second series in raised paper.
- **Data sits on a light sheet.** Maroon, indigo and violet are under 2:1 on any dark colour, so a chart, map or share in the eight data inks (14.3) keeps its light paper: give its panel `data-theme="gazette"`, and its inks, labels and outlines are exactly the light ones. Printing them on the dark panel is the opt-in form (board N7, #336): every shape takes an outline in `--rt-color-border-strong`, which is raised paper there (10.35:1), because the darkest inks have no edge of their own. `Swatch` and `Legend` have it already.
- **Buttons:** primary is raised paper with a carbon word and a blue shadow; Deploy is light press blue with a paper edge; Delete is an outline with a red edge, shadow and triangle.
- **Selected row:** lilac with a carbon word and a press-blue bar.
- Panels stay flat and framed (14.5), and pink stays on the live dot and the current-page marks.

| Words | Night | Panel | Well | Use |
|---|---|---|---|---|
| raised paper | 12.12 | 10.35 | 15.24 | Text |
| sunk paper | 9.93 | 8.48 | 12.48 | Secondary text |
| night dim | 5.39 | 4.60 | 6.78 | Disabled words, row rules |
| light press blue | 8.04 | 6.86 | 10.10 | Links, focus ring |

| Pair | Ratio | Use |
|---|---|---|
| carbon on light press blue | 10.23 | Secondary fills |
| live blue on the night well | 6.38 | Non-text: the live data series |
| red on the night panel | 3.87 | Non-text: the edge and mark of a destructive button |
| red on night | 4.53 | Non-text: the same edge on the page |

**Other backgrounds (opt-in, boards N7 and N12).** `data-rt-night` beside `data-scheme="dark"`, or the light page's name in `data-rt-page`, which brings its partner (14.2). `data-rt-night` wins where both are set. Deep teal has a lighter dim (`#AEBBB7`), as the theme's own is 3.80:1 on its panel, and it leans towards the teal end of the swing scale (14.3), so not under a swing map.

| `data-rt-night` | Page | Panel | Well | raised paper on panel | sunk paper on panel | light press blue on panel | night dim on panel | live blue on panel | red on panel |
|---|---|---|---|---|---|---|---|---|---|
| `mulberry` | `#4B1240` | `#611F54` | `#360C2E` | 10.51 | 8.61 | 6.97 | 4.68 | 4.40 | 3.93 |
| `deep-teal` | `#0C3B3A` | `#144F4D` | `#082B2A` | 8.54 | 7.00 | 5.66 | 4.70 | 3.58 | 3.20 |
| `carbon` | `#1F1D1A` | `#2E2B27` | `#161412` | 12.92 | 10.58 | 8.57 | 5.75 | 5.41 | 4.83 |
| `night-lilac` | `#30234F` | `#40316A` | `#231939` | 10.33 | 8.46 | 6.85 | 4.59 | 4.32 | 3.86 |
| `brass-ledger` | `#3B2E08` | `#48380A` | `#261D05` | 10.44 | 8.55 | 6.92 | 4.64 | 4.37 | 3.90 |
| `prussian-ledger` | `#152842` | `#1E3759` | `#0E1C30` | 11.03 | 9.04 | 7.32 | 4.91 | 4.62 | 4.13 |
| `mahogany-folio` | `#331D16` | `#45281F` | `#24140F` | 12.22 | 10.01 | 8.10 | 5.44 | 5.12 | 4.57 |
| `aubergine-file` | `#28113A` | `#391A50` | `#150920` | 13.40 | 10.98 | 8.89 | 5.96 | 5.61 | 5.01 |
| `carmine-archive` | `#321021` | `#451A32` | `#1E0914` | 13.31 | 10.91 | 8.83 | 5.92 | 5.58 | 4.98 |
