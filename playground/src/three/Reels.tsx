import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { CircleGeometry, RingGeometry, type Group, type Mesh } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { SimShared } from '../sim'
import { INK, useRiso } from './RisoMaterial'
import { roundedRect } from './shapes'

const CIRCLE = new CircleGeometry(1, 48)
const SPOKES = 6

interface ReelProps {
  /** Outer radius of the hub. */
  hub: number
  /** Initial tape pack radius. */
  pack: number
  position: [number, number, number]
  spinRef?: RefObject<Group | null>
  packRef?: RefObject<Group | null>
}

/** One reel: pink and blue overprinted tape pack behind, navy spoked hub in front. */
export function Reel({ hub, pack, position, spinRef, packRef }: ReelProps) {
  const navy = useRiso({ ink: INK.navy })
  const paper = useRiso({ ink: INK.paper })
  const blue = useRiso({ ink: INK.blue, shade: INK.navy, tone: 0.2, multiply: true })
  const pink = useRiso({ ink: INK.pink, multiply: true, offsetPx: [4, -3] })

  const blades = useMemo(() => {
    const out: RingGeometry[] = []
    for (let i = 0; i < SPOKES; i++) {
      out.push(new RingGeometry(hub * 0.42, hub * 0.9, 6, 1, (i * Math.PI * 2) / SPOKES, Math.PI / 10))
    }
    return out
  }, [hub])
  const rim = useMemo(() => new RingGeometry(hub * 0.86, hub, 40), [hub])
  const core = useMemo(() => new RingGeometry(hub * 0.3, hub * 0.42, 32), [hub])
  useEffect(
    () => () => {
      blades.forEach((g) => g.dispose())
      rim.dispose()
      core.dispose()
    },
    [blades, rim, core],
  )

  return (
    <group position={position}>
      <group ref={packRef} scale={[pack, pack, 1]}>
        <mesh geometry={CIRCLE} material={pink} renderOrder={1} />
        <mesh geometry={CIRCLE} material={blue} renderOrder={2} position={[0, 0, 0.004]} />
      </group>
      <group ref={spinRef} position={[0, 0, 0.012]}>
        <mesh geometry={CIRCLE} material={paper} scale={[hub * 0.42, hub * 0.42, 1]} />
        {blades.map((g, i) => (
          <mesh key={i} geometry={g} material={navy} position={[0, 0, 0.002]} />
        ))}
        <mesh geometry={rim} material={navy} position={[0, 0, 0.002]} />
        <mesh geometry={core} material={navy} position={[0, 0, 0.002]} />
      </group>
    </group>
  )
}

interface ReelsProps {
  sim: RefObject<SimShared>
  reduced: boolean
}

const HUB = 0.6
const PACK_MIN = 0.78
const PACK_MAX = 1.28
const REEL_X = 1.75
const REEL_Y = 0.05

/** "DNS, live": reel speed follows simulated queries per second. */
export default function Reels({ sim, reduced }: ReelsProps) {
  const supplySpin = useRef<Group>(null)
  const takeSpin = useRef<Group>(null)
  const supplyPack = useRef<Group>(null)
  const takePack = useRef<Group>(null)
  const tape = useRef<Mesh>(null)
  const state = useRef({ qps: 12, speed: 0, phase: 0 })
  const invalidate = useThree((s) => s.invalidate)

  const navy = useRiso({ ink: INK.navy })
  const paper = useRiso({ ink: INK.paper })
  const pink = useRiso({ ink: INK.pink, multiply: true, offsetPx: [5, -5] })
  const plate = useMemo(() => roundedRect(6.2, 2.9, 0.5), [])
  const outline = useMemo(() => roundedRect(6.28, 2.98, 0.54), [])
  const shadow = useMemo(() => roundedRect(6.28, 2.98, 0.54), [])
  useEffect(
    () => () => {
      plate.dispose()
      outline.dispose()
      shadow.dispose()
    },
    [plate, outline, shadow],
  )

  // Reduced motion renders a single still frame (frameloop="demand"), so draw the first pose now.
  useEffect(() => {
    if (reduced) invalidate()
  }, [reduced, invalidate])

  useFrame((_, delta) => {
    if (reduced) return
    const dt = Math.min(delta, 0.1)
    const s = state.current
    const shared = sim.current
    // Smooth the stepped qps value, then smooth the speed so pause and resume ease in and out.
    s.qps += (shared.target - s.qps) * (1 - Math.exp(-dt * 2))
    const targetSpeed = shared.paused ? 0 : 0.6 + s.qps * 0.2
    s.speed += (targetSpeed - s.speed) * (1 - Math.exp(-dt * 2.5))
    // Tape moves from the supply reel to the take-up reel, then loops back smoothly.
    s.phase = (s.phase + (s.speed * dt) / (Math.PI * 2 * 40)) % 1
    const fill = 0.5 - 0.5 * Math.cos(s.phase * Math.PI * 2)
    const supplyR = PACK_MAX - (PACK_MAX - PACK_MIN) * fill
    const takeR = PACK_MIN + (PACK_MAX - PACK_MIN) * fill

    if (supplySpin.current) supplySpin.current.rotation.z -= s.speed * dt
    if (takeSpin.current) takeSpin.current.rotation.z -= s.speed * dt
    supplyPack.current?.scale.set(supplyR, supplyR, 1)
    takePack.current?.scale.set(takeR, takeR, 1)

    const t = tape.current
    if (t) {
      const x1 = -REEL_X
      const y1 = REEL_Y - supplyR
      const x2 = REEL_X
      const y2 = REEL_Y - takeR
      t.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.01)
      t.rotation.z = Math.atan2(y2 - y1, x2 - x1)
      t.scale.set(Math.hypot(x2 - x1, y2 - y1), 1, 1)
    }
  })

  return (
    <>
      <color attach="background" args={[INK.paper]} />
      <mesh geometry={shadow} material={pink} renderOrder={1} position={[0, 0, -0.02]} />
      <mesh geometry={outline} material={navy} position={[0, 0, -0.01]} />
      <mesh geometry={plate} material={paper} />
      <Reel hub={HUB} pack={PACK_MAX} position={[-REEL_X, REEL_Y, 0.02]} spinRef={supplySpin} packRef={supplyPack} />
      <Reel hub={HUB} pack={PACK_MIN} position={[REEL_X, REEL_Y, 0.02]} spinRef={takeSpin} packRef={takePack} />
      <mesh ref={tape} material={navy} position={[0, REEL_Y - PACK_MAX, 0.03]}>
        <planeGeometry args={[1, 0.05]} />
      </mesh>
    </>
  )
}
