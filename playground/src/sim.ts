import { useCallback, useEffect, useRef, useState } from 'react'

/** Read by the 3D reels every frame, so it is a plain mutable object. */
export interface SimShared {
  target: number
  paused: boolean
}

export interface SimSnapshot {
  qps: number
  today: number
  blocked: number
}

/** Deterministic linear congruential generator, so the demo is repeatable. */
export function lcg(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

const TICK_MS = 1500

export function useSim() {
  const shared = useRef<SimShared>({ target: 12, paused: false })
  const rng = useRef(lcg(2027))
  const [paused, setPaused] = useState(false)
  const [snap, setSnap] = useState<SimSnapshot>({ qps: 12, today: 48210, blocked: 11.4 })

  useEffect(() => {
    if (paused) return
    const id = window.setInterval(() => {
      const qps = Math.round(4 + rng.current() * 26)
      const blocked = Math.round((9 + rng.current() * 7) * 10) / 10
      shared.current.target = qps
      setSnap((s) => ({ qps, blocked, today: s.today + Math.round(qps * (TICK_MS / 1000)) }))
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [paused])

  const toggle = useCallback(() => {
    setPaused((p) => !p)
  }, [])

  useEffect(() => {
    shared.current.paused = paused
  }, [paused])

  return { shared, snap, paused, toggle }
}
