import { useEffect, useMemo, useRef } from 'react'
import { BackSide, BufferGeometry, Float32BufferAttribute, type Group as Group3D } from 'three'
import { useFrame } from '@react-three/fiber'
import { REGIONS, type Group } from '../gazette/data'
import { useFitWidth } from './fit'
import { useInks } from './inks'
import { useRiso } from './RisoMaterial'

// Region towers (DESIGN.md 14.7): height for seats, the ink of the group with the most. The front is
// flat; the side and the top carry carbon dots instead of shade.
const WIDTH = 0.8
const PITCH = 1.3
const TALLEST = 2.6
const SPAN = 6.6
const LINE = 0.025
const RISE = 0.6 // seconds: the grow token
const most = Math.max(...REGIONS.map((r) => r.seats))

type Face = 'front' | 'side' | 'top'

/** Faces of boxes standing on the ground, each `grow` larger all round. */
function boxes(items: { x: number; h: number }[], faces: Face[], grow = 0): BufferGeometry {
  const out: number[] = []
  const w = WIDTH / 2 + grow
  for (const { x, h } of items) {
    const [l, r, t, b] = [x - w, x + w, h + grow, -grow]
    if (faces.includes('front')) out.push(l, b, w, r, b, w, r, t, w, l, b, w, r, t, w, l, t, w)
    if (faces.includes('side')) out.push(r, b, w, r, b, -w, r, t, -w, r, b, w, r, t, -w, r, t, w)
    if (faces.includes('top')) out.push(l, t, w, r, t, w, r, t, -w, l, t, w, r, t, -w, l, t, -w)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(out, 3))
  g.computeVertexNormals()
  return g
}

/** The outline: the far faces of a slightly larger box, drawn from inside. */
function outline(items: { x: number; h: number }[]): BufferGeometry {
  const w = WIDTH / 2 + LINE
  const out: number[] = []
  for (const { x, h } of items) {
    const [l, r, t, b] = [x - w, x + w, h + LINE, -LINE]
    const quad = (p: number[], q: number[], s: number[], u: number[]) => out.push(...p, ...q, ...s, ...p, ...s, ...u)
    quad([l, b, w], [r, b, w], [r, t, w], [l, t, w])
    quad([r, b, w], [r, b, -w], [r, t, -w], [r, t, w])
    quad([l, t, w], [r, t, w], [r, t, -w], [l, t, -w])
    quad([r, b, -w], [l, b, -w], [l, t, -w], [r, t, -w])
    quad([l, b, -w], [l, b, w], [l, t, w], [l, t, -w])
    quad([l, b, -w], [r, b, -w], [r, b, w], [l, b, w])
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(out, 3))
  g.computeVertexNormals()
  return g
}

function InkTowers({ slot, items }: { slot: Group['slot']; items: { x: number; h: number }[] }) {
  const inks = useInks()
  const ink = inks.slot(slot)
  const flat = useRiso({ ink, tone: 0 })
  const side = useRiso({ ink, shade: inks.carbon, tone: 0.36 })
  const top = useRiso({ ink, shade: inks.carbon, tone: 0.14 })
  const [front, right, lid] = useMemo(() => [boxes(items, ['front']), boxes(items, ['side']), boxes(items, ['top'])], [items])
  useEffect(() => () => [front, right, lid].forEach((g) => g.dispose()), [front, right, lid])
  return (
    <>
      <mesh geometry={front} material={flat} />
      <mesh geometry={right} material={side} />
      <mesh geometry={lid} material={top} />
    </>
  )
}

const TOWERS = REGIONS.map((r, i) => ({ x: (i - (REGIONS.length - 1) / 2) * PITCH, h: (r.seats / most) * TALLEST, slot: r.segments[0].slot }))
const SLOTS = [...new Set(TOWERS.map((t) => t.slot))].map((slot) => ({ slot, items: TOWERS.filter((t) => t.slot === slot) }))

export default function Towers({ reduced }: { reduced: boolean }) {
  const root = useRef<Group3D>(null)
  const fit = useRef<Group3D>(null)
  useFitWidth(fit, SPAN)
  const age = useRef(0)
  const inks = useInks()
  const line = useRiso({ ink: inks.carbon, side: BackSide, tone: 0 })
  const hull = useMemo(() => outline(TOWERS), [])
  useEffect(() => () => hull.dispose(), [hull])

  useFrame((_, delta) => {
    const g = root.current
    if (!g || age.current >= RISE) return
    age.current = reduced ? RISE : Math.min(RISE, age.current + Math.min(delta, 0.05))
    g.scale.y = Math.max(0.001, 1 - (1 - age.current / RISE) ** 3)
  })

  return (
    <>
      <color attach="background" args={[inks.paper]} />
      <group ref={fit} rotation={[0.3, -0.38, 0]}>
        <group ref={root} position={[0, -TALLEST / 2, 0]} scale={[1, 0.001, 1]}>
          {SLOTS.map((s) => (
            <InkTowers key={s.slot} {...s} />
          ))}
          <mesh geometry={hull} material={line} />
        </group>
      </group>
    </>
  )
}
