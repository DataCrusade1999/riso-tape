# Roadmap

The board is the live view: <https://github.com/users/DataCrusade1999/projects/5> (Status, Priority P0 to P2, Size S/M/L, Milestone). This file explains how it is organised. `docs/STATUS.md` stays the record of decisions and of what is done.

## Milestones, in order

| Milestone | Epic | What it covers |
|---|---|---|
| Foundations (done 2026-12-13) | [#125](https://github.com/DataCrusade1999/riso-tape/issues/125) | Token governance, accessibility standard, component definition of done, test harness, Playwright on Storybook, CSS lint, publint and attw |
| Batch 1 (done 2026-12-13) | [#126](https://github.com/DataCrusade1999/riso-tape/issues/126) | STATUS item 5: layout primitives, Button and Link, TextField and TextArea, StatusBadge, LiveLog, the Next and Vite consumer smokes, #76 |
| Components, the rest (done 2026-12-23) | [#127](https://github.com/DataCrusade1999/riso-tape/issues/127) | STATUS item 6: plan batches 6 to 11 and the boards they wait for |
| Docs and adoption (done 2026-12-23) | [#128](https://github.com/DataCrusade1999/riso-tape/issues/128) | STATUS items 6a and 10a: self-hosted fonts, Storybook as the public docs, foundations pages, the docs on the site (#350), the code editor (#354, #358), README guide, examples rebuilt from components, contribution guide |
| 1.0 | [#129](https://github.com/DataCrusade1999/riso-tape/issues/129) | Release hardening, versioning policy, DTCG `$deprecated` (scope set 2026-12-10, STATUS "Decisions made") |
| 3D building blocks (done 2026-12-23) | [#130](https://github.com/DataCrusade1999/riso-tape/issues/130) | STATUS item 7: the core package's optional `./three` export (#160; the separate `riso-tape-3d` package was dropped 2026-12-10), the playground's untested 3D paths, runtime cost |
| Bands theme (done 2026-12-23) | [#191](https://github.com/DataCrusade1999/riso-tape/issues/191) | STATUS item 7a: the second theme's tokens, grounds, components and Storybook switch |
| Gazette theme (done 2026-12-23) | [#257](https://github.com/DataCrusade1999/riso-tape/issues/257) | STATUS item 7b: the third theme's spec (#258), tokens, shared data inks, grounds, fonts, data components and motion |
| More backgrounds (done 2026-12-23) | [#373](https://github.com/DataCrusade1999/riso-tape/issues/373) | New dark backgrounds for all three themes, light and dark pages for Gazette, and every background, with its contrast, in the site's Themes guide |
| After 1.0 | none | The site integration (#118), moved out of 1.0 on 2026-12-10. The dark forms of all three themes (#115, #116, #333) and their opt-in looks (#330, #336) are done, 2026-12-22 |

Order inside a milestone comes from the "blocked by" links on each issue and from Priority. Issues labelled `needs board` wait for their `design board` issue; issues labelled `needs decision` wait for the owner.

## How an issue moves

An issue, then a branch off `dev` named `<type>/<issue>-<slug>`, then a PR into `dev` whose body says `Closes #N`, squash-merged through `/merge-pr`. Move the card to In Progress when the branch starts; closing the issue moves it to Done.

## Where the items came from

The issues were filed on 2026-12-09 from `docs/STATUS.md`, the open items in `docs/plans/react-components.md`, and a design-system maturity checklist audited against the repo. Checklist items that were already done (output parity across the token outputs, alias validation, dark contrast pairs, automatic semver releases) were not filed. Items that contradicted a recorded decision were dropped, because the owner's decisions take precedence:

- a CHANGELOG file (release notes are the changelog);
- pixel-comparison visual regression and Firefox, Safari and Edge runs in CI (the plan keeps CI to Chromium with no baselines);
- success, warning and info states (green is banned in Overprint; the statuses are Live, Paused, Down, Stale, Cached. Since 2026-12-12 the Bands theme uses teal for OK, `DESIGN.md` 13);
- building and shipping Button first (layout comes first, and nothing ships before batch 1 is complete);
- testing 3D on phones (phones never load WebGL).
