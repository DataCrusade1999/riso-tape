# riso-tape prototype

Desktop-first prototype of direction B ("riso-tape") for ashutosh-pandey.com. Visual source: `B6-Cassette3D` (hero) and `B5L-LiveDNS` (DNS panel). Layout follows `DESIGN.md` 2.10; the DNS panel follows 3.14 to 3.16.

## Run

```
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build, prints the chunk sizes
npm run lint       # oxlint
```

## What is being tested

1. **One shared WebGL context.** A single fixed full-viewport canvas with drei `<View.Port />`. It is created by `src/three/Root.tsx` with R3F's `createRoot` and `extend` (only the three classes used are registered), not `<Canvas>`, which would pull in all of three. Two drei `<View>`s (hero cassette, DNS reels) are portalled into their HTML slots and follow them while scrolling.
2. **Riso look without postprocessing.** `RisoMaterial` comes from the core package's `./three` export (`src/three/RisoMaterial.ts` wraps it in a hook); it is a `ShaderMaterial`: lighting only decides how many Bayer 8x8 dither dots print (screen-space, 2 css px cells scaled by dpr; the package default is 6). Overprint uses `MultiplyBlending` with `premultipliedAlpha`; each View clears to the paper colour so multiply lands on paper. Misregistration shifts a plate in clip space in the vertex shader. The pink shell prints solid (first plate on paper); pink tape discs and the blue plates multiply over it.
3. **Code split.** `src/App.tsx` loads `src/three/Scene.tsx` with `React.lazy`, after first paint, only when the checks below pass.
4. **Interaction.** Cassette tilts idly and follows the pointer (lerped, max 12 degrees) while the pointer is over it; hovering speeds the reels with eased acceleration. The DNS reels follow simulated queries per second from `src/sim.ts`. The supply pack shrinks and the take-up pack grows, ping-ponging smoothly rather than snapping back. Pause/Resume is a real button and eases the reels to a stop.

5. **Live DNS panel.** `src/DnsPanel.tsx`, driven by `src/sim.ts`: a pure, seeded `step(state, cfg)` that ticks every 500 ms on desktop, 1000 ms on phones and 5 s under reduced motion. It shows a counter strip with heartbeat and status badge; a streaming chart (blocked share as pink overprint, arrow-key readout, table view) beside the live log, 7:5 from 1120px; top blocked domains; and per-device and per-query-type breakdowns. A Stale banner shows after 10 s paused. The data is simulated and labelled as such.

## Fallbacks

Each slot contains an inline SVG riso drawing (`src/fallbacks/`). It shows while the chunk loads, and stays when:

- The package's gate, `canRender3D()` from `./three/support` (`DESIGN.md` 4.1), fails: under 900px, a coarse pointer or no hover, reduced motion, Save-Data, under 4 GB of memory or 4 cores where reported, or no WebGL 2. The 3D chunk is then never requested. It is checked once after first paint; the media half (900px, fine pointer, hover) stays live, so a window resized under 900px goes back to the SVGs.
- The chunk fails to load, WebGL creation throws, or the context is lost (`ThreeBoundary` and a `webglcontextlost` listener).

Other behaviour:

- `prefers-reduced-motion: reduce` at load: the SVG fallbacks, with their spin and the pulse dot off. Turned on after 3D has loaded: `frameloop="demand"`, one still frame, redrawn only on scroll and resize, no tilt or spin.
- Tab hidden: `frameloop="never"`.
- `dpr={[1, 1.5]}`, no tone mapping (`flat`).
- drei's HTML `View` tracks its own div and computes the pointer relative to it, so each View is portalled into its slot and fills it. Tilt and hover work over the hero art, not over the whole page.

## Measured bundle (`npm run build`)

| Chunk | Size | Gzip |
| --- | --- | --- |
| Main (`index-*.js`: React, app, DNS panel, SVG fallbacks) | 242.8 kB | 76.3 kB |
| 3D (`Scene-*.js`: three, R3F, drei `View`, scene) | 744.1 kB | 198.9 kB |
| CSS | 13.2 kB | 3.7 kB |

Measured 2026-12-08. The main chunk contains no three/R3F/drei code. The 3D chunk's budget is 200 kB gzip; most of what is left is three's `WebGLRenderer`. Vite's 500 kB warning refers to this lazy chunk.

## Known limits

- Checked in headless Chromium (software WebGL): desktop render and hover change, reduced motion renders a still frame, a 390px touch viewport never requests the 3D chunk. The WebGL-failure path was not forced in a browser.
- The page links are placeholders (`#`).
