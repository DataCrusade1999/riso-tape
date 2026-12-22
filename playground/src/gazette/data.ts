import type { DataScreen, DataSlot } from '../../../packages/core/dist/react/index.js'

// Every name and number here is made up.
export interface Group {
  label: string
  slot: DataSlot | 'other'
  screen?: DataScreen
}

const KITES: Group = { label: 'Kites', slot: 1 }
const ALLIES: Group = { label: 'Kite allies', slot: 1, screen: 'hatch' }
const LARKS: Group = { label: 'Larks', slot: 5 }
const OTHERS: Group = { label: 'Others', slot: 'other' }
const FRIENDS: Group = { label: 'Heron friends', slot: 2, screen: 'hatch-back' }
const PLUMS: Group = { label: 'Plums', slot: 6 }
const FERNS: Group = { label: 'Ferns', slot: 4 }
const OTTERS: Group = { label: 'Otters', slot: 3 }
const HERONS: Group = { label: 'Herons', slot: 2 }

/** In the order they sit, from the left. */
export const HOUSE = [
  { ...KITES, value: 74 },
  { ...LARKS, value: 6 },
  { ...ALLIES, value: 14 },
  { ...OTHERS, value: 7 },
  { ...FRIENDS, value: 16 },
  { ...PLUMS, value: 7 },
  { ...FERNS, value: 10 },
  { ...OTTERS, value: 16 },
  { ...HERONS, value: 30 },
]
export const SEATS = HOUSE.reduce((sum, g) => sum + g.value, 0)
export const MAJORITY = Math.floor(SEATS / 2) + 1

/** The five largest regions. The group with the most seats comes first. */
export const REGIONS = [
  { label: 'Northmoor', segments: [{ ...KITES, value: 31 }, { ...HERONS, value: 9 }, { ...FERNS, value: 8 }] },
  { label: 'Saltcoast', segments: [{ ...HERONS, value: 15 }, { ...FRIENDS, value: 14 }, { ...KITES, value: 10 }] },
  { label: 'Midvale', segments: [{ ...KITES, value: 19 }, { ...ALLIES, value: 12 }, { ...LARKS, value: 5 }] },
  { label: 'Southfen', segments: [{ ...OTTERS, value: 15 }, { ...KITES, value: 6 }, { ...PLUMS, value: 4 }] },
  { label: 'Eastry', segments: [{ ...KITES, value: 8 }, { ...HERONS, value: 6 }, { ...OTHERS, value: 6 }] },
].map((r) => ({ ...r, seats: r.segments.reduce((sum, s) => sum + s.value, 0) }))
