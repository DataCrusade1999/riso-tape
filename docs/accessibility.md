# Accessibility standard

Every riso-tape component meets this standard before it merges. `DESIGN.md` section 7 sets the rules; this page turns them into a checklist, says how each rule is checked, and describes the manual pass that automated tools cannot replace. The component definition of done links here.

## Baseline

WCAG 2.2 level AA is the floor. riso-tape is stricter in a few places:

| Topic | WCAG 2.2 AA | riso-tape |
|---|---|---|
| Target size | 24 by 24px (2.5.8) | 44px on desktop, 48px on a coarse pointer or at 600px and below (`--rt-target-min-*`) |
| Focus indicator | Visible (2.4.7), not hidden by sticky content (2.4.11) | One 3px ring in `--rt-color-focus-ring`, at least 3:1 against the ground it sits on |
| Text contrast | 4.5:1, or 3:1 at large sizes | The gated pairs in `DESIGN.md` 2.3. Federal blue text only at 24px, or 18.67px bold. Pink never carries text |
| Use of colour | Not the only cue (1.4.1) | Every status has a word and a shape. Red (Overprint) and coral (Bands) are only for failures and destructive actions; teal is Bands' OK. Pink, or any colour, is never the only indicator |
| Motion | Pause, stop or hide anything that moves for more than 5s (2.2.2); no flashes (2.3.1) | A reduced-motion path for everything that moves (`DESIGN.md` 5). Nothing flashes more than 3 times a second |

## Checklist for each component

### Semantics and naming

- [ ] It uses the native element when one exists: `button`, `a`, `input`, `select`, `table`, `dialog` semantics through Radix. No `div` with a click handler.
- [ ] ARIA only adds what HTML lacks. Radix attributes (`role`, `aria-*`, `data-state`) are never stripped or overridden.
- [ ] Every interactive element has an accessible name. A visible label comes first; `aria-label` is used only where no visible text exists, such as an icon button. Icons and decoration are `aria-hidden="true"`.
- [ ] Fields link their label (`for` or wrapping), their helper and error text (`aria-describedby`), and their invalid state (`aria-invalid`). A placeholder never replaces a label.
- [ ] Headings and landmarks are left to the consumer unless the component is itself a landmark (SiteHeader, BottomBar, Footer). Primary navigation is one `nav` per breakpoint.
- [ ] Ghost text, canvas content and 3D are `aria-hidden`, and anything they show also exists as DOM text.

### Keyboard

- [ ] Everything is reachable and operable by keyboard, in the visual order. No positive `tabindex`.
- [ ] Each component documents its keyboard map on its docs page. The shared ones:
  - Button: Enter and Space. Link: Enter.
  - Checkbox and Switch: Space. RadioGroup: one tab stop, then arrow keys.
  - Select, CommandBar, menus: arrow keys, Home and End, typeahead, Enter, Esc.
  - Dialog: focus moves in and is trapped, Esc closes, focus returns to the trigger.
  - Chart plot: one tab stop, then arrow keys move the readout.
  - Toasts: `F8` moves to the toast region. CommandBar: `Ctrl K` and `/`, never while typing in a field.
- [ ] A disabled control that should still explain itself uses `aria-disabled` and stays focusable; one that should be skipped uses `disabled`.
- [ ] Hover effects have focus and press equivalents. Content shown on hover (Tooltip) also shows on focus, can be dismissed with Esc, and stays while the pointer is over it (1.4.13).

### Focus

- [ ] Focus is shown with the shared ring (`--_ring` in `base.css`, from `--rt-focus-width` and `--rt-color-focus-ring`) on `:focus-visible`. Offsets come from the `focus.offset` tokens.
- [ ] `outline: none` or `outline: 0` appears only with a replacement ring.
- [ ] Sticky bars and the phone bottom bar never cover a focused element: scrollable targets set `scroll-margin`.
- [ ] Focus moves only when the user asked for it, or for route-level errors, where focus goes to the heading once.

### Dynamic content

- [ ] Changes the user needs to know about are announced through a live region that exists before the change: `polite` by default, `assertive` only for errors that block the task.
- [ ] Live feeds (LiveLog, LiveStatusBadge, counters) announce a summary at most every 10 seconds, never every tick.
- [ ] Loading states say so in text ("Loading", a visually hidden status), not only with a shimmer or dither.
- [ ] Toast "Working" to "Done" under one id is announced once per state.

### Motion

- [ ] Under `prefers-reduced-motion: reduce`, or the "Pause live updates" setting, transitions are instant; spin, tilt, pulse and slide stop; feeds batch every 5 seconds; readouts freeze on one frame (`DESIGN.md` 5).
- [ ] Anything that moves or updates for more than 5 seconds can be paused by the user.

### Contrast, colour and forced colours

- [ ] The component uses semantic roles (`--rt-color-*`), so every text-on-fill pair it draws is in `contrast-pairs.json`. A new pair is added there, and to `DESIGN.md` 2.3, in the same PR.
- [ ] Borders, rings and the meaning of every state survive `forced-colors: active`: borders and rings fall back to `currentColor` or system colours, and overprint, dither and misregistration are decoration only.
- [ ] Status variants each show a word and a glyph.

### Size, zoom and reflow

- [ ] Interactive targets meet `--rt-target-min-desktop` and `--rt-target-min-coarse`.
- [ ] Usable at 200% zoom, and at 320 CSS px wide without horizontal scrolling, except for content that needs two dimensions, such as a wide table (1.4.10).
- [ ] Text spacing overrides (1.4.12) do not clip text: no fixed heights on text containers.

## How each rule is checked

| Rule | Automated check | Manual step |
|---|---|---|
| Text and fill contrast | Contrast gate (`npm run contrast -w @datacrusade1999/riso-tape`, `contrast-pairs.json`) | None |
| Contrast as rendered, per state | `@axe-core/playwright` with colour contrast on, on the built Storybook (#85) | Until #85 lands: the Storybook a11y panel (axe, contrast on) on each state |
| Semantics, names, ARIA validity | `axe-core` in jsdom for each state (`expectNoA11yViolations`, #82); Radix attribute snapshots | Screen-reader pass |
| Keyboard operation | Testing Library `user-event` interaction tests (#82) | Keyboard-only pass |
| Focus ring present and not removed | Component CSS lint flags `outline: none` without a replacement (#83); Playwright reads computed focus-visible styles (#85) | Keyboard-only pass |
| Focus not obscured | Playwright `scroll-margin` and bottom-bar checks (#85) | Keyboard-only pass at 390px |
| Live regions and announcements | Fake-timer tests for throttling (#82) | Screen-reader pass |
| Reduced motion | Playwright `reducedMotion: reduce`, asserting no running animations (#85) | Toggle the OS setting once per component |
| Forced colours | Playwright `forcedColors: active` run (#85) | Windows contrast theme once per component |
| Status not by colour alone | Unit tests check the word and the glyph for each variant (#82) | None |
| Pink or red never as text colour; no all-caps or tracking | Component CSS lint (#83) | None |
| Target size | Playwright bounding-box checks: 48px at a coarse pointer and 390px, 44px at a fine pointer and 1280px (#85) | Until #85 lands: measure targets in the browser's dev tools at 390px and 1280px |
| Zoom and reflow | None | Zoom and reflow pass |
| Text spacing | None | Text-spacing pass |
| SSR does not break the accessibility tree | `renderToString` plus `hydrateRoot` with no warnings (#82) | None |

Automated checks find only part of the problems. A component is not done until the manual pass below is recorded.

## Manual pass

Run it on the component's Storybook stories, in every state the `States` story shows.

1. **Keyboard only:** unplug or ignore the mouse. Tab through every story, operate every control with the keys on its docs page, check the ring is always visible and never covered, and that focus returns where it should after a dialog, sheet or menu closes.
2. **Screen readers:** NVDA with Firefox or Chrome on Windows, and VoiceOver with Safari on macOS or iOS. Check the name, role, value and state of every control, the reading order, and what is announced when the state changes (toasts, live feeds, errors, loading). Components without dynamic content need one of the two; dialogs, toasts, live regions and the command bar need both. The toast's pass runs on GitHub's own Windows and macOS runners (`.github/workflows/screen-reader.yml`, `scripts/screen-reader/`), which write down what the reader said; a component that announces things can get a spec there too.
3. **Zoom and reflow:** 200% browser zoom at 1280px, and a 320px-wide viewport. Nothing is cut off, overlapping or only reachable by horizontal scrolling.
4. **Text spacing:** apply the WCAG 1.4.12 overrides (line height 1.5 times the font size, paragraph spacing 2 times, letter spacing 0.12 times, word spacing 0.16 times, for example with a text-spacing bookmarklet) and check that no text is clipped or overlaps.
5. **Reduced motion and forced colours:** turn on the OS reduced-motion setting and a Windows contrast theme, and check that nothing important disappears and nothing keeps moving.

Record the result on the component's Storybook docs page, under "Accessibility": the date, the browser and screen-reader versions used, and any known issue with a link to its GitHub issue. A known issue that breaks WCAG 2.2 AA blocks the component from shipping.
