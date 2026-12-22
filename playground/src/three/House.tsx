import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, type Group as Group3D } from 'three'
import { useFrame } from '@react-three/fiber'
import { HOUSE, MAJORITY, SEATS } from '../gazette/data'
import { useFitWidth } from './fit'
import { useInks } from './inks'
import { useRiso } from './RisoMaterial'

// The hemicycle (DESIGN.md 14.7): a short disc a seat on tiered rows, unlit flat inks, one mesh an ink.
const ROWS = 7
const INNER = 1.25
const OUTER = 3
const TIER = 0.09
const DISC = { r: 0.108, h: 0.07, sides: 12 }
const SWAY = (6 * Math.PI) / 180
const SPAN = 7.4 // the widest the sway gets
const HALF_SWING = 10 // seconds: the tilt token, one way

interface Seat {
  x: number
  y: number
  z: number
  angle: number
}

/** Seats in half rings, ordered by angle, so each group fills a wedge from the left. */
function seating(): Seat[] {
  const radii = Array.from({ length: ROWS }, (_, i) => INNER + ((OUTER - INNER) * i) / (ROWS - 1))
  const length = radii.reduce((a, b) => a + b, 0)
  const counts = radii.map((r) => Math.floor((SEATS * r) / length))
  for (let left = SEATS - counts.reduce((a, b) => a + b, 0), i = ROWS - 1; left > 0; left--, i--) counts[i]++
  return radii
    .flatMap((r, row) =>
      Array.from({ length: counts[row] }, (_, k) => {
        const angle = Math.PI * (1 - k / (counts[row] - 1))
        return { x: r * Math.cos(angle), y: row * TIER, z: -r * Math.sin(angle), angle }
      }),
    )
    .sort((a, b) => b.angle - a.angle || a.y - b.y)
}

const geometry = (points: number[]): BufferGeometry => {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.computeVertexNormals()
  return g
}

const corner = (s: Seat, r: number, k: number): [number, number] => {
  const a = ((k - 0.5) / DISC.sides) * Math.PI * 2
  return [s.x + r * Math.cos(a), s.z + r * Math.sin(a)]
}

/** The tops of these seats: discs, or rings for an ally. */
function tops(seats: Seat[], ring: boolean): BufferGeometry {
  const out: number[] = []
  for (const s of seats) {
    const y = s.y + DISC.h
    for (let k = 0; k < DISC.sides; k++) {
      const [ax, az] = corner(s, DISC.r, k)
      const [bx, bz] = corner(s, DISC.r, k + 1)
      if (ring) {
        const [cx, cz] = corner(s, DISC.r * 0.55, k)
        const [dx, dz] = corner(s, DISC.r * 0.55, k + 1)
        out.push(ax, y, az, cx, y, cz, bx, y, bz, bx, y, bz, cx, y, cz, dx, y, dz)
      } else if (k > 0 && k < DISC.sides - 1) {
        const [ox, oz] = corner(s, DISC.r, 0)
        out.push(ox, y, oz, bx, y, bz, ax, y, az)
      }
    }
  }
  return geometry(out)
}

/** The edges that face the reader, 15° past each side: the sway and the pointer turn it 12° at most. */
function edges(seats: Seat[]): BufferGeometry {
  const out: number[] = []
  for (const s of seats) {
    for (let k = 0; k <= DISC.sides / 2; k++) {
      const [ax, az] = corner(s, DISC.r, k)
      const [bx, bz] = corner(s, DISC.r, k + 1)
      const top = s.y + DISC.h
      out.push(ax, s.y, az, ax, top, az, bx, s.y, bz, bx, s.y, bz, ax, top, az, bx, top, bz)
    }
  }
  return geometry(out)
}

/** The majority: a line laid over the tiers between two seats. */
function line(seats: Seat[]): BufferGeometry {
  const a = (seats[MAJORITY - 1].angle + seats[MAJORITY].angle) / 2
  const at = (r: number, side: number) => {
    const y = ((r - INNER) / (OUTER - INNER)) * (ROWS - 1) * TIER + DISC.h + 0.02
    return [r * Math.cos(a) + side * Math.sin(a), y, -r * Math.sin(a) + side * Math.cos(a)]
  }
  const [p, q, s, t] = [at(INNER - 0.25, 0.02), at(OUTER + 0.25, 0.02), at(OUTER + 0.25, -0.02), at(INNER - 0.25, -0.02)]
  return geometry([...p, ...q, ...s, ...p, ...s, ...t])
}

function Plate({ ink, geometry }: { ink: string; geometry: BufferGeometry }) {
  return <mesh geometry={geometry} material={useRiso({ ink, tone: 0 })} />
}

export default function House({ reduced }: { reduced: boolean }) {
  const root = useRef<Group3D>(null)
  const fit = useRef<Group3D>(null)
  useFitWidth(fit, SPAN)
  const pointer = useRef({ x: 0, y: 0 })
  const inks = useInks()
  const plates = useMemo(() => {
    const seats = seating()
    let from = 0
    const groups = HOUSE.map((g) => {
      const mine = seats.slice(from, (from += g.value))
      return { key: g.label, ink: inks.slot(g.slot), geometry: tops(mine, g.screen !== undefined) }
    })
    return [...groups, { key: 'edges', ink: inks.carbon, geometry: edges(seats) }, { key: 'majority', ink: inks.carbon, geometry: line(seats) }]
  }, [inks])
  useEffect(() => () => plates.forEach((p) => p.geometry.dispose()), [plates])

  // The canvas takes no pointer events, so the parallax reads the window.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 }
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useFrame((state, delta) => {
    const g = root.current
    if (!g || reduced) return
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 3)
    const turn = -Math.cos((state.clock.elapsedTime / HALF_SWING) * Math.PI) * SWAY + pointer.current.x * SWAY
    g.rotation.y += (turn - g.rotation.y) * k
    g.rotation.x += (pointer.current.y * SWAY - g.rotation.x) * k
  })

  return (
    <>
      <color attach="background" args={[inks.paper]} />
      <group ref={fit} rotation={[0.75, 0, 0]}>
        <group ref={root} position={[0, 0, 1.35]}>
          {plates.map((p) => (
            <Plate key={p.key} ink={p.ink} geometry={p.geometry} />
          ))}
        </group>
      </group>
    </>
  )
}
