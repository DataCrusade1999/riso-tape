import { PILE, VIEW, across } from '../bands/piles'
import { discs, type Room } from '../bands/rooms'

const tilt = (PILE.tilt * Math.PI) / 180
const RX = PILE.radius
const RY = PILE.radius * Math.sin(tilt)
const H = PILE.height * Math.cos(tilt)
const STEP = PILE.step * Math.cos(tilt)

/** The piles as a still drawing. */
export default function PilesFallback({ rooms }: { rooms: Room[] }) {
  return (
    <svg className="fallback" viewBox={`${-VIEW.width / 2} 0 ${VIEW.width} ${VIEW.height}`} role="presentation" focusable="false">
      {rooms.map((room, i) => {
        const count = discs(room)
        const x = across(i, rooms.length)
        const top = VIEW.floor - RY - (count - 1) * STEP - H
        return (
          <g key={room.name} className="cut" fill={`var(--rt-band-${room.ink})`}>
            {Array.from({ length: count }, (_, k) => {
              const y = VIEW.floor - RY - k * STEP
              return (
                <g key={k}>
                  <path d={`M${x - RX} ${y - H}v${H}a${RX} ${RY} 0 0 0 ${RX * 2} 0v${-H}z`} />
                  <ellipse cx={x} cy={y - H} rx={RX} ry={RY} />
                </g>
              )
            })}
            <ellipse cx={x} cy={top} rx={RX * 0.42} ry={RY * 0.42} fill="var(--rt-paper-base)" />
            <ellipse cx={x} cy={top} rx={RX * 0.12} ry={RY * 0.12} fill="var(--rt-ink-navy)" />
          </g>
        )
      })}
    </svg>
  )
}
