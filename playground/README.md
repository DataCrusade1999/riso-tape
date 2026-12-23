# riso-tape's 3D showcase

Published at <https://riso-tape.ashutosh-pandey.is-a.dev/showcase/>. Three pages built from the package's public components, the way a consumer would build them, with desktop 3D on top:

- **`index.html`** (Overprint): a cassette hero, a live DNS panel whose reels turn with its numbers, and links to the guide and the code. Visual source: boards B6 and B5L. The panel follows `DESIGN.md` 3.14 to 3.16.
- **`bands/index.html`** (Bands): a word cut from five bands of card, and made-up live numbers as piles of discs (board B33, `DESIGN.md` 13.7).
- **`gazette/index.html`** (Gazette): election results drawn flat and in 3D, a hemicycle and region towers (`DESIGN.md` 14.7). Every name and number is made up.

Layout follows `DESIGN.md` 2.10. `src/styles.css` holds layout only: anything that looks like a component belongs in the package.

## Run

The playground imports the package's build, so build that first, from the repo root:

```
npm ci && npm run build -w packages/core
cd playground && npm ci
npm run dev        # http://localhost:5173, and /bands/ and /gazette/ under it
npm run build      # tsc + vite build, prints the chunk sizes
npm run lint       # oxlint
npm run preview    # serves the build on http://localhost:4173
npm run measure    # what the 3D costs, against a running preview; needs a real GPU
```

## Layout of the code

| File | What it holds |
| --- | --- |
| `src/App.tsx`, `src/DnsPanel.tsx` | The Overprint page and its panel: Panel, Heartbeat, Counter, LiveChart, LiveLog, DataTable with CellBar, Grid |
| `src/site.ts` | The cassette's label, and the links between the pages and back to the site |
| `src/sim.ts` | The panel's simulated DNS queries. A tick every 500 ms on desktop, 1 s on phones, 5 s under reduced motion. LiveLog's Pause stops everything |
| `src/bands/` | The Bands page, its made-up listeners, and the shapes that its flat and 3D drawings share |
| `src/gazette/` | The Gazette page and its made-up data |
| `src/scene3d.ts` | When a page may show 3D, and which slots have drawn |
| `src/three/Stage.tsx` | The page's one canvas, and `SlotView`, which draws a scene into an HTML slot |
| `src/three/Scene.tsx`, `BandsScene.tsx`, `GazetteScene.tsx` | Each page's scene, loaded lazily |
| `src/three/{Cassette,Reels,Word,Piles,House,Towers}.tsx` | The objects. Example code: the package ships building blocks, not objects |

## How the 3D works

1. **One shared WebGL context.** A fixed, full-viewport canvas with drei's `<View.Port />`, created by `src/three/Root.tsx` with R3F's `createRoot` and `extend` (only the three classes used are registered), not `<Canvas>`, which would pull in all of three. Each slot is a drei `<View>` portalled into its HTML element, so it follows the page.
2. **Riso look without postprocessing.** `RisoMaterial` comes from the package's `./three` export (`src/three/RisoMaterial.ts` wraps it in a hook). Lighting only decides how many Bayer 8x8 dots print, in cells of 2 CSS px. Overprint multiplies over the paper, and misregistration shifts a plate in clip space.
3. **It runs only when seen.** The loop stops when every slot is more than 200px off-screen, and when the tab is hidden.
4. **Motion.** The cassette tilts idly and follows the pointer over it; the reels follow the simulated queries a second. The word sways and leans up to 6°, and a disc drops when a room gains one. The hemicycle sways 6° and the towers rise in 600ms.

## Flat versions

Each slot holds the flat version of its scene: the package's `Cassette`, the drawings in `src/fallbacks/`, `UnitGrid`, and a list of bars. It shows while the 3D loads, and stays when:

- `canRender3D()` from `./three/support` (`DESIGN.md` 4.1) says no: under 900px, a coarse pointer or no hover, reduced motion, Save-Data, under 4 GB of memory or 4 cores where reported, or no WebGL 2. The 3D code is then never requested. It is checked once after first paint; the media half stays live, so a window resized under 900px goes back to the flat version.
- The code fails to load, WebGL creation throws, or the context is lost (`ThreeBoundary` and a `webglcontextlost` listener).

Reduced motion turned on after 3D has loaded leaves one still frame, redrawn only on scroll and resize.

## Measured size (`npm run build`, 2026-12-23, gzip)

| | `index.html` | `bands/index.html` | `gazette/index.html` |
| --- | --- | --- | --- |
| JavaScript before any 3D (React, the package, the page) | 126.2 kB | 115.6 kB | 117.5 kB |
| Lazy 3D code (three, R3F, drei's `View`, the scene) | 198.4 kB | 197.4 kB | 197.5 kB |

The CSS is 33 kB, the package's whole stylesheet and tokens. The 3D budget is 200 kB for each page, checked in CI by `scripts/check-scene-budget.mjs`. Vite's 500 kB warning refers to this lazy chunk. Frame times, draw calls and memory are in `DESIGN.md` 4.1.

## Known limits

- Tilt and hover work over each 3D slot, not over the whole page (drei's `View` reads the pointer relative to its own element).
- The links to `/` and `/docs/` work on the published site only.
