import { useEffect, useMemo, useRef } from 'react'
import { BackSide, ExtrudeGeometry, Shape, ShapeGeometry, ShapeUtils, type Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { BOX, CARDS, DEPTH, OUTLINE, STANCE } from '../bands/word'
import { useBandInks } from './bandInks'
import { useFitWidth } from './fit'
import { useRiso } from './RisoMaterial'

// The cut word (board B33): five cards of solid ink behind a paper face, each edged in the line colour.
const UNIT = 0.003 // scene units a font unit
const LINE = 9 // font units
const SPAN = 7.6 // the widest the lean gets
const CURVE = 4
const LEAN = (6 * Math.PI) / 180
const HALF_SWING = 10 // seconds: the tilt token, one way
const STILL = { x: (STANCE.pitch * Math.PI) / 180, y: (STANCE.yaw * Math.PI) / 180 }

/** The outline as shapes, y up. It has only M, L, Q, C and Z, and each hole follows the letter it is cut from. */
function shapes(): Shape[] {
  const cut: Shape[] = []
  for (const contour of OUTLINE.match(/M[^M]+/g)!) {
    const path = new Shape()
    for (const [, command, rest] of contour.matchAll(/([MLQC])([^MLQCZ]*)/g)) {
      const [a, b, c, d, e, f] = rest.match(/-?\d+/g)!.map((n, i) => (i % 2 ? -Number(n) : Number(n)))
      if (command === 'M') path.moveTo(a, b)
      else if (command === 'L') path.lineTo(a, b)
      else if (command === 'Q') path.quadraticCurveTo(a, b, c, d)
      else path.bezierCurveTo(a, b, c, d, e, f)
    }
    // The font draws letters clockwise and holes the other way.
    if (ShapeUtils.isClockWise(path.getPoints(CURVE))) cut.push(path)
    else cut.at(-1)!.holes.push(path)
  }
  return cut
}

function Card({ geometry, ink, z }: { geometry: ExtrudeGeometry; ink: string; z: number }) {
  const { navy } = useBandInks()
  return <mesh geometry={geometry} material={useRiso({ ink, shade: navy, density: 0.7 })} position-z={z} />
}

export default function Word({ reduced }: { reduced: boolean }) {
  const root = useRef<Group>(null)
  const fit = useRef<Group>(null)
  useFitWidth(fit, SPAN)
  const pointer = useRef({ x: 0, y: 0 })
  const inks = useBandInks()
  const line = useRiso({ ink: inks.line, side: BackSide, tone: 0 })
  const paper = useRiso({ ink: inks.paper, tone: 0 })
  const [face, card, edge] = useMemo(() => {
    const cut = shapes()
    return [
      new ShapeGeometry(cut, CURVE),
      new ExtrudeGeometry(cut, { depth: DEPTH, bevelEnabled: false, curveSegments: CURVE }),
      new ExtrudeGeometry(cut, { depth: DEPTH, bevelSize: LINE, bevelThickness: LINE, bevelSegments: 1, curveSegments: CURVE }),
    ]
  }, [])
  useEffect(() => () => [face, card, edge].forEach((g) => g.dispose()), [face, card, edge])

  // The canvas takes no pointer events, so the lean reads the window.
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
    const sway = (-Math.cos((state.clock.elapsedTime / HALF_SWING) * Math.PI) * LEAN) / 2
    g.rotation.y += (STILL.y + sway + pointer.current.x * LEAN - g.rotation.y) * k
    g.rotation.x += (STILL.x + pointer.current.y * LEAN - g.rotation.x) * k
  })

  return (
    <group ref={fit}>
      <group ref={root} rotation={[STILL.x, STILL.y, 0]}>
        <group scale={UNIT} position={[(-(BOX.left + BOX.right) / 2) * UNIT, ((BOX.top + BOX.bottom) / 2) * UNIT, (CARDS.length * DEPTH * UNIT) / 2]}>
          <mesh geometry={face} material={paper} position-z={3} />
          {CARDS.map((ink, i) => (
            <group key={ink}>
              <Card geometry={card} ink={inks.band(ink)} z={-(i + 1) * DEPTH} />
              <mesh geometry={edge} material={line} position-z={-(i + 1) * DEPTH} />
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}
