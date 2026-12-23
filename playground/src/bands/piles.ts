/** How the piles stand: 100 units is one unit of the 3D scene (board B33). */
export const PILE = { radius: 62, pitch: 160, height: 32, step: 38, tilt: 24 }
/** The drawing's box, which the slot and the row of names share. */
export const VIEW = { width: 840, height: 520, floor: 470 }
export const across = (i: number, count: number) => (i - (count - 1) / 2) * PILE.pitch
