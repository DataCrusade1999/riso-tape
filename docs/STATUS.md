# Status and handoff

Last updated 2026-12-07. Read this first when picking the work up again.

## What riso-tape is

The design system for ashutosh-pandey.com (repo `DataCrusade1999/supreme-enigma`, local `E:\Personal\looper`), built to be reused in other projects. It looks like a two-colour risograph print on cassette-label stock. The full system is in `DESIGN.md`; tokens are in `tokens/tokens.json`.

## Decisions made so far

- Direction B ("Side A, side B", riso cassette J-card) won over A to E.
- Inks: Federal Blue `#0078BF` and Fluorescent Pink `#FF48B0` on cool paper `#f1f2ee`, multiply overprint, dither dots, misregistration. Text in navy `#1d2340` or deep blue `#00558a`. Pink never carries text.
- Red `#F56A76` with navy text is for failures (Down, Stale, errors) and destructive actions.
- Type is "mixed": Bricolage Grotesque for text and UI; Grenze Gotisch for the name; Sixtyfour for numbers; other display faces from the B7 type lab chosen per use case.
- Desktop may use three.js (React Three Fiber) in several places. Phones and touch tablets get static riso drawings, never WebGL. Reduced motion gets a still frame.
- The 3D layer ships as a separate optional package, `@datacrusade1999/riso-tape-3d`. Its lazy chunk budget is 200 kB gzip (the playground measures 199 kB).
- shadcn only as invisible Radix plumbing. No Chakra.
- Layout uses the full screen width: a fluid 12-column grid, wrap-and-stretch lists, prose held to a 68ch column inside the grid. No list numbering. Page transitions are cuts.
- Dark theme (Night stock) is specified but not shipped until it is drawn on a canvas board and reviewed.
- Dashboards should feel live: streaming charts, ticking counters, pulsing status.
- The site should hint at DevOps (the owner's direction), not centre on one tool such as BGM Looper.
- Storybook is the reference app for components.
- License MIT.

The remaining smaller questions all take the defaults recorded in `DESIGN.md` section 11.

## Where things are

| Thing | Location |
|---|---|
| Design canvas (all boards: directions A to E, B1 to B7, B5L live DNS) | https://claude.ai/artifact/NwHc4uespBLtZJzDcTULXx |
| Spec | `DESIGN.md` |
| Tokens | `tokens/tokens.json` (W3C DTCG) |
| React Three Fiber prototype (hero cassette, live reels) | `playground/` (`npm install && npm run dev`) |
| Core package (token build, later the React components) | `packages/core/` |

## Work in progress at the end of 2026-12-07

Check `git status` and `git log` first; anything below that is already committed is done.

1. Playground full-width layout: re-laid to the layout spec, being verified at 1120, 1440, 1920, 2560 and 390 px. Push once verified.
2. "DNS, live" panel in the playground: fill it with analytics (streaming bar chart with blocked share, live query log, top blocked domains, per-device and per-type breakdown, counter strip; reels stay as the flow indicator). Simulated data. Push once verified in a browser.
3. `packages/core` token build: Style Dictionary v4 producing `dist/css/tokens.css`, `dist/css/theme.css` (Tailwind v4 `@theme`), `dist/tokens.js` with types, and a contrast check over every colour pair in `DESIGN.md` 2.3, with Vitest tests. Push once build, tests and the contrast check pass. If a spec colour pair fails, decide the fix; do not lower the threshold.
4. React component plan: Radix-backed components in `packages/core` (export `./react`), plain CSS on the token variables, Storybook as the reference app, tests with Vitest, Testing Library and axe. First batch: layout primitives, Button, TextField, StatusBadge, LiveLog. Then the rest of the component list in `DESIGN.md` section 3.

## After that

- Build the components in small batches, each with Storybook stories and tests.
- Build `packages/3d` from the playground code once the 2D cassette component exists.
- Draw canvas boards for the proposed pieces (ghost and danger buttons, switch, select list, error toast, dark theme, red Down status).
- Publish both packages to npm.
- Bring riso-tape into ashutosh-pandey.com through an issue and a PR in `supreme-enigma`.

## Known issues

- The 3D views only react to the pointer over their own area (a drei `View` limit).
- Dev mode logs "R3F.createRoot should only be called once!" under React StrictMode. Production is unaffected.
- Not yet tested in a browser: the WebGL-failure fallback and the hidden-tab pause.
