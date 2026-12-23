import { useEffect, useMemo, useRef } from 'react'
import { BackSide, BufferGeometry, Float32BufferAttribute, type Group, type Mesh } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { PILE, VIEW, across } from '../bands/piles'
import { MOST, discs, type Room } from '../bands/rooms'
import { useBandInks } from './bandInks'
import { useFitWidth } from './fit'
import { useRiso } from './RisoMaterial'

// Disc piles (board B33): one mesh of solid ink and one of outline a pile, cut to its number of discs.
const [R, H, STEP] = [PILE.radius / 100, PILE.height / 100, PILE.step / 100]
const SIDES = 28
const LINE = 0.025
const FALL = 0.22 // seconds
const FROM = 1.1 // how far above its place a new disc starts
const TILT = (PILE.tilt * Math.PI) / 180

const geometry = (points: number[]): BufferGeometry => {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.computeVertexNormals()
  return g
}
const rim = (r: number, k: number): [number, number] => [r * Math.cos((k / SIDES) * Math.PI * 2), r * Math.sin((k / SIDES) * Math.PI * 2)]

/** Every disc a pile can have, `grow` larger all round, lowest first so a draw range cuts the pile. */
function pile(grow: number): BufferGeometry {
  const out: number[] = []
  const r = R + grow
  for (let n = 0; n < MOST; n++) {
    const [low, high] = [n * STEP - grow, n * STEP + H + grow]
    for (let k = 0; k < SIDES; k++) {
      const [ax, az] = rim(r, k)
      const [bx, bz] = rim(r, k + 1)
      out.push(ax, low, az, ax, high, az, bx, low, bz, bx, low, bz, ax, high, az, bx, high, bz)
      out.push(0, high, 0, bx, high, bz, ax, high, az, 0, low, 0, ax, low, az, bx, low, bz)
    }
  }
  return geometry(out)
}
const PER_DISC = SIDES * 12

/** A ring lying flat: the label in the middle of the top disc. */
function label(inner: number, outer: number): BufferGeometry {
  const out: number[] = []
  for (let k = 0; k < SIDES; k++) {
    const [[ax, az], [bx, bz], [cx, cz], [dx, dz]] = [rim(outer, k), rim(outer, k + 1), rim(inner, k), rim(inner, k + 1)]
    out.push(ax, 0, az, cx, 0, cz, bx, 0, bz, bx, 0, bz, cx, 0, cz, dx, 0, dz)
  }
  return geometry(out)
}

function Pile({ x, count, ink, ring, reduced }: { x: number; count: number; ink: string; ring: BufferGeometry; reduced: boolean }) {
  const { navy, line, paper } = useBandInks()
  const solid = useRiso({ ink, shade: navy, density: 0.45 })
  const edge = useRiso({ ink: line, side: BackSide, tone: 0 })
  const plain = useRiso({ ink: paper, tone: 0 })
  const invalidate = useThree((s) => s.invalidate)
  const top = useRef<Mesh>(null)
  const [body, outline] = useMemo(() => [pile(0), pile(LINE)], [])
  useEffect(() => () => [body, outline].forEach((g) => g.dispose()), [body, outline])
  const fall = useRef({ count, age: FALL })

  // A new count cuts the pile at once; the disc it gained then falls into place.
  useEffect(() => {
    const now = fall.current
    now.age = count > now.count && !reduced ? 0 : FALL
    now.count = count
    invalidate()
  }, [count, reduced, invalidate])

  useFrame((_, delta) => {
    const now = fall.current
    now.age = Math.min(FALL, now.age + Math.min(delta, 0.05))
    const lift = FROM * (1 - (now.age / FALL) ** 2)
    const from = (now.count - 1) * PER_DISC
    for (const [g, grow] of [[body, 0], [outline, LINE]] as const) {
      g.setDrawRange(0, now.count * PER_DISC)
      const at = g.getAttribute('position')
      const [low, high] = [(now.count - 1) * STEP - grow + lift, (now.count - 1) * STEP + H + grow + lift]
      if (at.getY(from) === Math.fround(low)) continue
      // Twelve points a side, in the order pile() lays them down.
      for (let k = 0; k < SIDES; k++) [low, high, low, low, high, high, high, high, high, low, low, low].forEach((y, j) => at.setY(from + k * 12 + j, y))
      at.needsUpdate = true
    }
    top.current!.position.y = (now.count - 1) * STEP + H + lift + 0.012
  })

  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={body} material={solid} />
      <mesh geometry={outline} material={edge} />
      <mesh ref={top} geometry={ring} material={plain} />
    </group>
  )
}

export default function Piles({ rooms, reduced }: { rooms: Room[]; reduced: boolean }) {
  const fit = useRef<Group>(null)
  useFitWidth(fit, VIEW.width / 100)
  const inks = useBandInks()
  const ring = useMemo(() => label(R * 0.12, R * 0.42), [])
  useEffect(() => () => ring.dispose(), [ring])
  // The floor sits where the flat drawing has it.
  const floor = (VIEW.height / 2 - VIEW.floor + PILE.radius * Math.sin(TILT)) / 100
  return (
    <group ref={fit}>
      <group position={[0, floor, 0]} rotation={[TILT, 0, 0]}>
        {rooms.map((room, i) => (
          <Pile key={room.name} x={across(i, rooms.length) / 100} count={discs(room)} ink={inks.band(room.ink)} ring={ring} reduced={reduced} />
        ))}
      </group>
    </group>
  )
}
