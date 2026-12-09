---
paths:
  - playground/**
---

# `playground/`: the R3F prototype

Commands live in the root `CLAUDE.md`. The playground is **not** an npm workspace: it has its own lockfile, and `npm ci` runs inside `playground/`. It imports the built faces from `../packages/core/dist`, so the core build (or at least `build-fonts.mjs`) runs first; CI's playground job does that.

- **3D loads only where it can run.** `App.tsx` lazy-loads `three/Scene.tsx` after first paint and only on desktop with WebGL (`shouldLoad3D()` in `capability.ts`: not under 768px, not `pointer: coarse`, WebGL2 present). Phones and touch devices never request the chunk and keep the SVG fallbacks in `src/fallbacks/`. Any failure in the 3D module (chunk load, WebGL context) is caught by `ThreeBoundary` and leaves the fallbacks in place.
- **One shared WebGL canvas** (`three/Root.tsx`, a stand-in for R3F's `<Canvas>` that registers only the three classes it uses) with drei `View`s portalled into HTML slots. Root keeps one R3F root per canvas under StrictMode by deferring the unmount a tick.
- **Frame loop:** `always` normally, `never` while the tab is hidden, `demand` under reduced motion (one still frame; Scene redraws on scroll, resize and slot size changes).
- `three/RisoMaterial.ts` does the riso look in a shader (Bayer dither, multiply overprint, misregistration), with no postprocessing.
- `sim.ts` is a pure, seeded `step(state, cfg)` simulation. Its state drives `DnsPanel.tsx`, and a mutable `shared` ref feeds the 3D reels every frame.
- **Budget:** the lazy `Scene` chunk stays under 200 kB gzip (`npm run build` prints chunk sizes). *(Not checked in CI.)*
- `Scene.tsx` filters one three.js warning (R3F's `THREE.Clock` deprecation) through `setConsoleFunction`; every other three log passes through. Drop the filter once R3F stops creating a Clock.
- The 3D code is planned to move into `packages/3d` (`@datacrusade1999/riso-tape-3d`, see STATUS).
- **Browser checks:** layout at 1120, 1440, 1920 and 390 px, screenshots under `.shots/` (gitignored); delete any `.playwright-mcp/` folder afterwards.
