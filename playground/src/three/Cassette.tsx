import { useEffect, useMemo, useRef, useState } from 'react'
import { BackSide, CanvasTexture, CircleGeometry, MeshBasicMaterial, SRGBColorSpace, type Group } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import RoundedBox from './RoundedBox'
import { INK, useRiso } from './RisoMaterial'
import { Reel } from './Reels'
import { merge, roundedRect, trapezoid } from './shapes'
import { LABEL as LABEL_TEXT } from '../site'

// 1 unit = 100 css px of the reference design (B6-Cassette3D).
const W = 5.2
const H = 3.3
const D = 0.56
const FRONT = D / 2
const MAX_TILT = (12 * Math.PI) / 180
const LABEL = { w: 4.68, h: 1.26 }

const dot = (r: number, x: number, y: number, z: number) => new CircleGeometry(r, 24).translate(x, y, z)
const HOLES = [-1.29, 1.29]
const SCREWS = [
  [-2.43, 1.43],
  [2.43, 1.43],
  [-2.43, -1.43],
  [2.43, -1.43],
]

async function drawLabel(): Promise<HTMLCanvasElement> {
  await Promise.all([
    document.fonts.load('800 46px "Grenze Gotisch"'),
    document.fonts.load('700 18px "Bricolage Grotesque"'),
  ]).catch(() => undefined) // offline: draw with the fallback faces rather than never drawing
  await document.fonts.ready
  const S = 4
  const w = LABEL.w * 100
  const h = LABEL.h * 100
  const c = document.createElement('canvas')
  c.width = w * S
  c.height = h * S
  const ctx = c.getContext('2d')!
  ctx.scale(S, S)
  ctx.fillStyle = INK.paper
  ctx.fillRect(0, 0, w, h)

  // Name: pink plate offset, blue plate multiplied over it.
  ctx.textBaseline = 'top'
  ctx.font = '800 46px "Grenze Gotisch", serif'
  ctx.fillStyle = INK.pink
  ctx.fillText(LABEL_TEXT.name, 24, 12)
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = INK.blue
  ctx.fillText(LABEL_TEXT.name, 20, 9)

  ctx.globalCompositeOperation = 'source-over'

  ctx.font = '700 18px "Bricolage Grotesque", sans-serif'
  ctx.fillStyle = '#00558a'
  ctx.fillText(LABEL_TEXT.line, 20, 70)

  // Bottom strip: blue with navy dots.
  ctx.fillStyle = INK.blue
  ctx.fillRect(0, h - 18, w, 18)
  ctx.fillStyle = 'rgba(29,35,64,0.35)'
  for (let y = h - 17; y < h; y += 5) for (let x = 2; x < w; x += 5) ctx.fillRect(x, y, 1.4, 1.4)

  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, w - 4, h - 4)
  return c
}

interface CassetteProps {
  reduced: boolean
}

/** Procedural cassette (the pink shell is the first plate on paper, so it prints solid; later plates multiply over it): pink shell, blue-and-paper J-card, window with two reels. */
export default function Cassette({ reduced }: CassetteProps) {
  const root = useRef<Group>(null)
  const reelL = useRef<Group>(null)
  const reelR = useRef<Group>(null)
  const hover = useRef(false)
  const speed = useRef(1.2)
  const gl = useThree((s) => s.gl)
  const [label, setLabel] = useState<CanvasTexture | null>(null)

  const hull = useRiso({ ink: INK.navy, side: BackSide })
  const shell = useRiso({ ink: INK.pink, shade: INK.navy, density: 1.9, offset: [2.5, -2.5] })
  const navy = useRiso({ ink: INK.navy })
  const paperDots = useRiso({ ink: INK.paper, halftone: true, tone: 0.22 })
  const navyDots = useRiso({ ink: INK.navy, halftone: true, tone: 0.32 })
  const strip = useRiso({ ink: INK.blue, shade: INK.navy, tone: 0.35, multiply: true })
  const paper = useMemo(() => new MeshBasicMaterial({ color: INK.paper, toneMapped: false }), [])
  const labelMat = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), [])

  const labelGeo = useMemo(() => roundedRect(LABEL.w, LABEL.h, 0.03), [])
  // What prints on the front in one ink is one mesh, so one draw call: the window's edge, the holes' edges and the screws ...
  const navyFront = useMemo(
    () =>
      merge([
        roundedRect(3.02, 0.94, 0.47).translate(0, -0.47, FRONT + 0.008),
        ...HOLES.map((x) => dot(0.1, x, -1.36, FRONT + 0.02)),
        ...SCREWS.map(([x, y]) => dot(0.05, x, y, FRONT + 0.01)),
      ]),
    [],
  )
  // ... and the paper inside the window and the holes.
  const paperFront = useMemo(() => merge([roundedRect(2.96, 0.88, 0.44).translate(0, -0.47, FRONT + 0.012), ...HOLES.map((x) => dot(0.07, x, -1.36, FRONT + 0.022))]), [])
  const stripGeo = useMemo(() => trapezoid(3.8, 3.34, 0.62), [])

  useEffect(() => {
    let dead = false
    let tex: CanvasTexture | null = null
    void drawLabel().then((canvas) => {
      if (dead) return
      tex = new CanvasTexture(canvas)
      tex.colorSpace = SRGBColorSpace
      tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
      labelMat.map = tex
      labelMat.needsUpdate = true
      setLabel(tex)
    })
    return () => {
      dead = true
      tex?.dispose()
    }
  }, [gl, labelMat])

  useEffect(
    () => () => {
      paper.dispose()
      labelMat.dispose()
      labelGeo.dispose()
      navyFront.dispose()
      paperFront.dispose()
      stripGeo.dispose()
    },
    [paper, labelMat, labelGeo, navyFront, paperFront, stripGeo],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1) // a long gap (hidden tab) must not jump the pose
    const g = root.current
    if (!g || reduced) return
    const t = state.clock.elapsedTime
    // The View only receives pointer events over its own slot, so tilt follows the pointer while it is over the cassette.
    const px = hover.current ? Math.max(-1, Math.min(1, state.pointer.x)) : 0
    const py = hover.current ? Math.max(-1, Math.min(1, state.pointer.y)) : 0
    const ty = -0.36 + Math.sin(t * 0.4) * 0.09 + px * MAX_TILT
    const tx = -0.1 + Math.sin(t * 0.31) * 0.05 - py * MAX_TILT
    const k = 1 - Math.exp(-dt * 3)
    g.rotation.y += (ty - g.rotation.y) * k
    g.rotation.x += (tx - g.rotation.x) * k

    // Reels ease toward the hover speed, so there is no jump when the pointer enters or leaves.
    speed.current += ((hover.current ? 9 : 1.2) - speed.current) * (1 - Math.exp(-dt * 2.5))
    if (reelL.current) reelL.current.rotation.z -= speed.current * dt
    if (reelR.current) reelR.current.rotation.z -= speed.current * dt
  })

  const z = FRONT
  return (
    <>
      <color attach="background" args={[INK.paper]} />
      <group
        ref={root}
        rotation={[-0.1, -0.36, 0]}
        onPointerOver={() => (hover.current = true)}
        onPointerOut={() => (hover.current = false)}
      >
        <RoundedBox args={[W + 0.05, H + 0.05, D + 0.05]} radius={0.18} smoothness={4}>
          <primitive object={hull} attach="material" />
        </RoundedBox>
        <RoundedBox args={[W, H, D]} radius={0.16} smoothness={4} renderOrder={0}>
          <primitive object={shell} attach="material" />
        </RoundedBox>

        {/* Dot patches on the front, as in the reference. */}
        <mesh material={navyDots} position={[1.45, -0.9, z + 0.004]}>
          <planeGeometry args={[2.3, 1.5]} />
        </mesh>
        <mesh material={paperDots} position={[-2.1, -0.6, z + 0.004]}>
          <planeGeometry args={[0.8, 1.5]} />
        </mesh>

        {/* J-card */}
        <mesh geometry={labelGeo} material={label ? labelMat : paper} position={[-0.04, 0.82, z + 0.01]} />

        {/* Window, holes and screws, then the reels */}
        <mesh geometry={navyFront} material={navy} />
        <mesh geometry={paperFront} material={paper} />
        <Reel hub={0.28} pack={0.4} position={[-0.88, -0.47, z + 0.014]} spinRef={reelL} />
        <Reel hub={0.28} pack={0.31} position={[0.88, -0.47, z + 0.014]} spinRef={reelR} />

        {/* Blue base plate, overprinted on the pink shell */}
        <mesh geometry={stripGeo} material={strip} renderOrder={3} position={[0, -1.34, z + 0.006]} />
      </group>
    </>
  )
}
