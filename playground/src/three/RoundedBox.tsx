import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { BufferAttribute, ExtrudeGeometry, Shape, Vector3 } from 'three'

const EPS = 0.00001

function createShape(width: number, height: number, radius0: number): Shape {
  const shape = new Shape()
  const radius = radius0 - EPS
  shape.absarc(EPS, EPS, EPS, -Math.PI / 2, -Math.PI, true)
  shape.absarc(EPS, height - radius * 2, EPS, Math.PI, Math.PI / 2, true)
  shape.absarc(width - radius * 2, height - radius * 2, EPS, Math.PI / 2, 0, true)
  shape.absarc(width - radius * 2, EPS, EPS, 0, -Math.PI / 2, true)
  return shape
}

/** Smooths normals across faces whose angle is under creaseAngle (same algorithm as three-stdlib's toCreasedNormals, for a non-indexed geometry). */
function creaseNormals(geometry: ExtrudeGeometry, creaseAngle: number) {
  const creaseDot = Math.cos(creaseAngle)
  const hashMultiplier = (1 + 1e-10) * 100
  const verts = [new Vector3(), new Vector3(), new Vector3()]
  const t1 = new Vector3()
  const t2 = new Vector3()
  const faceNormal = new Vector3()
  const sum = new Vector3()
  const hash = (v: Vector3) => `${~~(v.x * hashMultiplier)},${~~(v.y * hashMultiplier)},${~~(v.z * hashMultiplier)}`
  const pos = geometry.attributes.position
  const faces = pos.count / 3
  const load = (i: number) => {
    for (let n = 0; n < 3; n++) verts[n].fromBufferAttribute(pos, i * 3 + n)
    t1.subVectors(verts[2], verts[1])
    t2.subVectors(verts[0], verts[1])
    return faceNormal.crossVectors(t1, t2).normalize()
  }
  const byVertex: Record<string, Vector3[]> = {}
  for (let i = 0; i < faces; i++) {
    const normal = load(i).clone()
    for (const v of verts) (byVertex[hash(v)] ??= []).push(normal)
  }
  const out = new BufferAttribute(new Float32Array(pos.count * 3), 3, false)
  for (let i = 0; i < faces; i++) {
    load(i)
    for (let n = 0; n < 3; n++) {
      sum.set(0, 0, 0)
      for (const other of byVertex[hash(verts[n])]) if (faceNormal.dot(other) > creaseDot) sum.add(other)
      sum.normalize()
      out.setXYZ(i * 3 + n, sum.x, sum.y, sum.z)
    }
  }
  geometry.setAttribute('normal', out)
}

interface RoundedBoxProps {
  args: [number, number, number]
  radius: number
  smoothness?: number
  renderOrder?: number
  children?: ReactNode
}

/** Local stand-in for drei's RoundedBox, which pulls in three-stdlib for one normals helper. */
export default function RoundedBox({ args: [width, height, depth], radius, smoothness = 4, renderOrder, children }: RoundedBoxProps) {
  const geo = useRef<ExtrudeGeometry>(null)
  const shape = useMemo(() => createShape(width, height, radius), [width, height, radius])
  const params = useMemo(
    () => ({
      depth: depth - radius * 2,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 1,
      bevelSize: radius - EPS,
      bevelThickness: radius,
      curveSegments: smoothness,
    }),
    [depth, radius, smoothness],
  )
  useLayoutEffect(() => {
    if (!geo.current) return
    geo.current.center()
    creaseNormals(geo.current, 0.4)
  }, [shape, params])
  return (
    <mesh renderOrder={renderOrder}>
      <extrudeGeometry ref={geo} args={[shape, params]} />
      {children}
    </mesh>
  )
}
