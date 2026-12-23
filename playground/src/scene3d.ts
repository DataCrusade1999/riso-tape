import { useCallback, useEffect, useState } from 'react'
// The package's gate (DESIGN.md 4.1). support.js imports no three, so it stays in the main chunk.
import { canRender3D } from '../../packages/core/dist/three/support.js'
import { useMedia } from './capability'

/** When a page may show its 3D, and which of its slots have drawn. */
export function useScene3D() {
  const [allowed, setAllowed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [drawn, setDrawn] = useState<ReadonlySet<string>>(new Set())
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  // The media half of canRender3D, kept live: a window resized under 900px goes back to the SVGs.
  const desktop = useMedia('(min-width: 900px) and (pointer: fine) and (hover: hover)')

  // Decide once, after first paint, so the 3D chunk never competes with it.
  useEffect(() => {
    let t = 0
    const raf = requestAnimationFrame(() => {
      t = window.setTimeout(() => setAllowed(canRender3D()), 0)
    })
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
    }
  }, [])

  const enabled = allowed && !failed && desktop
  // A new canvas starts blank, so its slots have to draw again before they cover the flat version.
  const [wasEnabled, setWasEnabled] = useState(enabled)
  if (wasEnabled !== enabled) {
    setWasEnabled(enabled)
    if (!enabled) setDrawn(new Set())
  }
  const onReady = useCallback((slot: string) => setDrawn((d) => new Set(d).add(slot)), [])
  const onFail = useCallback(() => setFailed(true), [])
  return { enabled, reduced, ready: (slot: string) => enabled && drawn.has(slot), onReady, onFail }
}
