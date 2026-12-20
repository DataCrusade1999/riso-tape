---
paths:
  - playground/**
---

# `playground/`: the R3F prototype

Commands live in the root `CLAUDE.md`. The playground is **not** an npm workspace: it has its own lockfile, and `npm ci` runs inside `playground/`. It imports the built faces and the `./three` build from `../packages/core/dist`, so the core build (or at least `build-fonts.mjs` and `npm run build:three -w packages/core`) runs first; CI's playground job does that. `vite.config.ts` dedupes `three` so the core build's import resolves to the playground's copy.

- **3D loads only where it can run.** `App.tsx` lazy-loads `three/Scene.tsx` after first paint and only when the package's gate passes (`canRender3D()` from `packages/core/dist/three/support.js`, `DESIGN.md` 4.1: 900px and up, a fine pointer that hovers, no reduced motion, no Save-Data, enough memory and cores, WebGL2); import only `support.js` there, never `index.js`, which would pull three into the main chunk. Phones, touch devices and reduced motion never request the chunk and keep the SVG fallbacks in `src/fallbacks/`. Any failure in the 3D module (chunk load, WebGL context) is caught by `ThreeBoundary` and leaves the fallbacks in place.
- **One shared WebGL canvas** (`three/Root.tsx`, a stand-in for R3F's `<Canvas>` that registers only the three classes it uses) with drei `View`s portalled into HTML slots. Root keeps one R3F root per canvas under StrictMode by deferring the unmount a tick.
- **Frame loop:** `always` normally, `never` while the tab is hidden, `demand` when reduced motion is turned on after 3D loaded (one still frame; Scene redraws on scroll, resize and slot size changes).
- `three/RisoMaterial.ts` wraps the package's `RisoMaterial` (Bayer dither, multiply overprint, misregistration, no postprocessing) in a `useRiso` hook that keeps the playground's 2px dither cell; the package default is 6px.
- `sim.ts` is a pure, seeded `step(state, cfg)` simulation. Its state drives `DnsPanel.tsx`, and a mutable `shared` ref feeds the 3D reels every frame.
- **Budget:** the lazy `Scene` chunk stays under 200 kB gzip (`npm run build` prints chunk sizes). *(Enforced: `scripts/check-scene-budget.mjs` in the playground CI job reads the budget from `three.chunk-gzip-kb`.)*
- `Scene.tsx` filters one three.js warning (R3F's `THREE.Clock` deprecation) through `setConsoleFunction`; every other three log passes through. Drop the filter once R3F stops creating a Clock.
- Cassette, Reels, Root, the View setup and the fallbacks are example code and stay here: the package ships building blocks, not objects (STATUS item 7, #160). When the playground needs something generic, fix it in `packages/core/src/three`, not in the example.
- **Browser checks:** layout at 1120, 1440, 1920 and 390 px, screenshots under `.shots/` (gitignored); delete any `.playwright-mcp/` folder afterwards.
