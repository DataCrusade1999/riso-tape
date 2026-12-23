import { useEffect, useState } from 'react'
import { lcg } from '../sim'

export interface Room {
  name: string
  /** Its ink, a `--rt-band-*` name. */
  ink: 'teal' | 'gold' | 'coral' | 'magenta' | 'nile'
  listeners: number
}

/** Listeners a disc stands for. */
export const PER_DISC = 40
/** The tallest a pile gets. */
export const MOST = 9
export const discs = (room: Room) => Math.round(room.listeners / PER_DISC)

const START: Room[] = [
  { name: 'Main stage', ink: 'teal', listeners: 352 },
  { name: 'Garden', ink: 'gold', listeners: 244 },
  { name: 'Rooftop', ink: 'coral', listeners: 281 },
  { name: 'Cellar', ink: 'magenta', listeners: 118 },
  { name: 'Tent', ink: 'nile', listeners: 203 },
]
const FEWEST = 45
const next = lcg(33)

/** One tick: people come and go in two of the rooms, fewer of them than a disc stands for. */
export function step(rooms: Room[]): Room[] {
  const moved = new Set([Math.floor(next() * rooms.length), Math.floor(next() * rooms.length)])
  return rooms.map((room, i) =>
    moved.has(i) ? { ...room, listeners: Math.max(FEWEST, Math.min(MOST * PER_DISC, room.listeners + Math.round((next() - 0.5) * 70))) } : room,
  )
}

/** Made-up listeners, moving once a second, or every five for people who ask for less motion. */
export function useRooms(reduced: boolean) {
  const [state, setState] = useState(() => ({ rooms: START, at: Date.now(), reports: 0 }))
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const id = window.setInterval(() => setState((s) => ({ rooms: step(s.rooms), at: Date.now(), reports: s.reports + 1 })), reduced ? 5000 : 1000)
    return () => window.clearInterval(id)
  }, [paused, reduced])
  return { ...state, paused, setPaused }
}
