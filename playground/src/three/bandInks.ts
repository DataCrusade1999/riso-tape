import { useState } from 'react'

/** The page's band inks and its line colour, read from the theme's CSS variables once. */
export function useBandInks() {
  const [inks] = useState(() => {
    const css = getComputedStyle(document.documentElement)
    const read = (name: string) => css.getPropertyValue(`--rt-${name}`).trim()
    return { paper: read('paper-base'), navy: read('ink-navy'), line: read('color-border-strong'), band: (name: string) => read(`band-${name}`) }
  })
  return inks
}
