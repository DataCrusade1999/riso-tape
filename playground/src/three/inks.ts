import { useState } from 'react'
import type { Group } from '../gazette/data'

/** The page's own data inks, read from the theme's CSS variables once. */
export function useInks() {
  const [inks] = useState(() => {
    const css = getComputedStyle(document.documentElement)
    const read = (name: string) => css.getPropertyValue(`--rt-${name}`).trim()
    return {
      paper: read('color-surface-raised'),
      carbon: read('color-text-primary'),
      slot: (slot: Group['slot']) => read(slot === 'other' ? 'color-data-margin-1' : `color-data-cat-${slot}`),
    }
  })
  return inks
}
