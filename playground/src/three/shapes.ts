import { Float32BufferAttribute, Shape, ShapeGeometry } from 'three'

export function roundedRect(w: number, h: number, r: number): ShapeGeometry {
  const x = -w / 2
  const y = -h / 2
  const s = new Shape()
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r)
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h)
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r)
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  const g = new ShapeGeometry(s, 16)
  // ShapeGeometry UVs are in shape units; remap to 0..1 so textures cover the plane.
  const pos = g.getAttribute('position')
  const uv: number[] = []
  for (let i = 0; i < pos.count; i++) uv.push((pos.getX(i) - x) / w, (pos.getY(i) - y) / h)
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

/** Isosceles trapezoid, wide edge at the bottom. */
export function trapezoid(bottom: number, top: number, h: number): ShapeGeometry {
  const s = new Shape()
  s.moveTo(-bottom / 2, -h / 2)
  s.lineTo(bottom / 2, -h / 2)
  s.lineTo(top / 2, h / 2)
  s.lineTo(-top / 2, h / 2)
  s.closePath()
  return new ShapeGeometry(s)
}
