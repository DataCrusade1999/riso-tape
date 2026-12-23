import { BOX, CARDS, DEPTH, OUTLINE, STANCE } from '../bands/word'

const rad = (deg: number) => (deg * Math.PI) / 180
const [cy, sy, cp, sp] = [Math.cos(rad(STANCE.yaw)), Math.sin(rad(STANCE.yaw)), Math.cos(rad(STANCE.pitch)), Math.sin(rad(STANCE.pitch))]
const DEEP = CARDS.length * DEPTH
const STEP = 9

/** The word's plane `z` units back, seen as the 3D one stands. */
function plane(z: number) {
  const [x, y, back] = [-(BOX.left + BOX.right) / 2, -(BOX.top + BOX.bottom) / 2, DEEP / 2 - z]
  // Right, down and near, turned by the yaw and then the pitch.
  const [a, b, c, d] = [cy, -sy * sp, 0, cp]
  return `matrix(${a} ${b} ${c} ${d} ${a * x + sy * back} ${b * x + d * y + cy * sp * back})`
}

/** The cut word as a still drawing: each card is its outline, laid down again and again towards the reader. */
export default function WordFallback() {
  const slices = CARDS.flatMap((ink, card) =>
    Array.from({ length: Math.ceil(DEPTH / STEP) }, (_, i) => ({ ink, z: Math.min((card + 1) * DEPTH, card * DEPTH + (i + 1) * STEP), rim: (i + 1) * STEP >= DEPTH })),
  ).reverse()
  return (
    <svg className="fallback" viewBox="-1300 -860 2600 1720" role="presentation" focusable="false">
      <defs>
        <path id="loud" d={OUTLINE} strokeLinejoin="round" />
      </defs>
      {/* A letter's strokes overlap in the font, so its edge is drawn first and its ink over that. */}
      {slices.map(({ ink, z, rim }) => (
        <g key={z} fill={`var(--rt-band-${ink})`}>
          {rim && <use href="#loud" transform={plane(z)} className="cut" />}
          <use href="#loud" transform={plane(z)} />
        </g>
      ))}
      <use href="#loud" transform={plane(0)} className="cut" />
      <use href="#loud" transform={plane(0)} fill="var(--rt-paper-base)" />
    </svg>
  )
}
