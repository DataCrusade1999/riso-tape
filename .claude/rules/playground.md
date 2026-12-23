---
paths:
  - playground/**
---

# `playground/`: the site's 3D showcase, a consumer of the package

Commands live in the root `CLAUDE.md`; `playground/README.md` maps the code. The playground is **not** an npm workspace: it has its own lockfile, and `npm ci` runs inside `playground/`. It imports the package's CSS, faces, `./react` and `./three` from `../packages/core/dist`, so the core build runs first (CI's playground job does that). `vite.config.ts` dedupes `three`, `react`, `react-dom`, `radix-ui` and `cmdk`, so the core build's imports resolve to the playground's copies.

- **Published at `/showcase/`** (#385), with `/playground/` redirecting there; the folder and the CI job keep the name. The content is generic: no person's name, job or site copy. `src/site.ts` holds the cassette's label and the links back to the site.
- **Pages are built from public components only** (#109). `src/styles.css` holds layout; a missing look or a broken part is fixed in `packages/core`, not here. Three pages: `index.html` (Overprint), `bands/index.html` (board B33) and `gazette/index.html`. All their data is made up; no board's real numbers go here.
- **3D loads only where it can run.** `scene3d.ts` runs the package's gate after first paint (`canRender3D()` from `packages/core/dist/three/support.js`, `DESIGN.md` 4.1); import only `support.js` there, never `index.js`, which would pull three into the main chunk. Phones, touch devices and reduced motion never request the 3D code and keep the flat version in the same slot. Any failure in the 3D module (chunk load, WebGL context) is caught by `ThreeBoundary` and leaves the flat version in place.
- **One shared WebGL canvas** (`three/Stage.tsx` on `three/Root.tsx`, a stand-in for R3F's `<Canvas>` that registers only the three classes it uses) with drei `View`s portalled into HTML slots (`SlotView`). Root keeps one R3F root per canvas under StrictMode by deferring the unmount a tick.
- **Frame loop:** `always` while a slot is within 200px of the screen, `never` while the tab is hidden, `demand` otherwise and when reduced motion is turned on after 3D loaded (one still frame; Stage redraws on scroll, resize and slot size changes).
- **Fit by the camera's aspect, not `viewport.width`** (`three/fit.ts`): inside a drei View the viewport is the whole canvas's, so a wide object clips in a narrow slot.
- `three/RisoMaterial.ts` wraps the package's `RisoMaterial` in a `useRiso` hook that disposes it on unmount.
- `sim.ts` simulates the DNS queries. Its state drives `DnsPanel.tsx`, and a mutable `shared` ref feeds the 3D reels every frame.
- **Budget:** each page's lazy 3D code stays under 200 kB gzip. *(Enforced: `scripts/check-scene-budget.mjs` in the playground CI job reads the budget from `three.chunk-gzip-kb`.)* Frame time, draw calls, triangles and memory: `npm run measure` against `npm run preview`, on a machine with a GPU, after changing a scene.
- `Stage.tsx` filters one three.js warning (R3F's `THREE.Clock` deprecation) through `setConsoleFunction`; every other three log passes through. Drop the filter once R3F stops creating a Clock.
- The objects, scenes and Stage are example code and stay here: the package ships building blocks, not objects (STATUS item 7, #160).
- **Browser checks:** layout at 1120, 1440, 1920 and 390 px, every page, screenshots under `.shots/` (gitignored); delete any `.playwright-mcp/` folder afterwards.
