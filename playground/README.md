# riso-tape prototype

Desktop-first prototype of direction B ("riso-tape") for ashutosh-pandey.com. Visual source: `B6-Cassette3D` (hero) and `B5L-LiveDNS` (DNS panel).

## Run

```
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build, prints the chunk sizes
npm run lint       # oxlint
```

## What is being tested

1. **One shared WebGL context.** A single fixed full-viewport `<Canvas>` with drei `<View.Port />`. Two drei `<View>`s (hero cassette, DNS reels) are portalled into their HTML slots and follow them while scrolling.
2. **Riso look without postprocessing.** `src/three/RisoMaterial.ts` is a `ShaderMaterial`: lighting only decides how many Bayer 8x8 dither dots print (screen-space, 2 css px cells scaled by dpr). Overprint uses `MultiplyBlending` with `premultipliedAlpha`; each View clears to the paper colour so multiply lands on paper. Misregistration shifts a plate in clip space in the vertex shader. The pink shell prints solid (first plate on paper); pink tape discs and the blue plates multiply over it.
3. **Code split.** `src/App.tsx` loads `src/three/Scene.tsx` with `React.lazy`, after first paint, only when the checks below pass.
4. **Interaction.** Cassette tilts idly and follows the pointer (lerped, max 12 degrees) while the pointer is over it; hovering speeds the reels with eased acceleration. The DNS reels follow simulated queries per second (deterministic LCG, new value every 1.5 s, smoothed). The supply pack shrinks and the take-up pack grows, ping-ponging smoothly rather than snapping back. Pause/Resume is a real button and eases the reels to a stop.

## Fallbacks

Each slot contains an inline SVG riso drawing (`src/fallbacks/`). It shows while the chunk loads, and stays when:

- `(max-width: 767px)` or `(pointer: coarse)` matches: the 3D chunk is never requested.
- WebGL 2 is unavailable (`hasWebGL()` in `src/capability.ts`).
- The chunk fails to load, WebGL creation throws, or the context is lost (`ThreeBoundary` and a `webglcontextlost` listener).

Other behaviour:

- `prefers-reduced-motion: reduce`: `frameloop="demand"`, one still frame, redrawn only on scroll and resize. No tilt or spin. SVG spin and the pulse dot are off too.
- Tab hidden: `frameloop="never"`.
- `dpr={[1, 1.5]}`, no tone mapping (`flat`).
- drei's HTML `View` tracks its own div and computes the pointer relative to it, so each View is portalled into its slot and fills it. Tilt and hover work over the hero art, not over the whole page.

## Measured bundle (`npm run build`)

| Chunk | Size | Gzip |
| --- | --- | --- |
| Main (`index-*.js`: React, app, SVG fallbacks) | 232.0 kB | 72.8 kB |
| 3D (`Scene-*.js`: three, R3F, drei, scene) | 937.6 kB | 249.3 kB |
| CSS | 5.0 kB | 1.8 kB |

The main chunk contains no three/R3F/drei code. The 3D chunk is large; `@react-three/drei` is imported from its barrel and only `View`, `RoundedBox` and `PerspectiveCamera` are used, so trimming that is the first thing to try.

## Known limits

- Checked in headless Chromium (software WebGL): desktop render and hover change, reduced motion renders a still frame, a 390px touch viewport never requests the 3D chunk. The WebGL-failure path was not forced in a browser.
- The page links are placeholders (`#`).
