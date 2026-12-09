import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useFrame, useThree } from '@react-three/fiber'
import { View } from '@react-three/drei'
import DefaultCamera from './DefaultCamera'
import { useDocumentHidden } from '../capability'
import type { SimShared } from '../sim'
import Root from './Root'
import Cassette from './Cassette'
import Reels from './Reels'
import { setConsoleFunction } from 'three'

// R3F 9.8 (the latest) still creates a THREE.Clock for its frame loop, and three r183+ warns that
// Clock is deprecated on every root. Drop that one message; every other three log goes through.
setConsoleFunction((type: 'log' | 'warn' | 'error', message: string, ...params: unknown[]) => {
  if (type === 'warn' && message.startsWith('THREE.Clock: This module has been deprecated')) return
  console[type](message, ...params)
})

export type SlotName = 'hero' | 'reels'

interface SceneProps {
  /** Page root: pointer events are read from here, so HTML and 3D share one event surface. */
  eventSource: HTMLElement
  /** drei's HTML View tracks its own div, so each View is portalled into its slot and fills it. */
  heroSlot: HTMLElement
  reelsSlot: HTMLElement
  sim: RefObject<SimShared>
  reduced: boolean
  onReady: (slot: SlotName) => void
  onFail: () => void
}

/** With frameloop="demand" nothing redraws on scroll, and the Views follow their slots, so redraw on scroll, resize and when a slot or the page changes size (grid reflow moves the slots without a window resize). */
function RedrawOnScroll({ targets }: { targets: HTMLElement[] }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const redraw = () => invalidate()
    redraw()
    window.addEventListener('scroll', redraw, { passive: true })
    window.addEventListener('resize', redraw)
    const ro = new ResizeObserver(redraw)
    targets.forEach((t) => ro.observe(t))
    return () => {
      window.removeEventListener('scroll', redraw)
      window.removeEventListener('resize', redraw)
      ro.disconnect()
    }
  }, [invalidate, targets])
  return null
}

/** Reports once the View has drawn a couple of frames, so the SVG fallback is not hidden too early. */
function Ready({ slot, onReady }: { slot: SlotName; onReady: (s: SlotName) => void }) {
  const frames = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useFrame(() => {
    frames.current++
    if (frames.current === 2) onReady(slot)
    else if (frames.current < 2) invalidate()
  })
  return null
}

export default function Scene3D({ eventSource, heroSlot, reelsSlot, sim, reduced, onReady, onFail }: SceneProps) {
  const hidden = useDocumentHidden()
  const targets = useMemo(() => [eventSource, heroSlot, reelsSlot], [eventSource, heroSlot, reelsSlot])
  const frameloop = reduced ? 'demand' : hidden ? 'never' : 'always'

  return (
    <>
      <div className="canvas-layer" aria-hidden="true">
        <Root
          eventSource={eventSource}
          frameloop={frameloop}
          onCreated={(gl) => gl.domElement.addEventListener('webglcontextlost', onFail)}
        >
          <View.Port />
          {reduced && <RedrawOnScroll targets={targets} />}
        </Root>
      </div>

      {createPortal(
        <View className="view-fill">
          <DefaultCamera position={[0, 0, 9.4]} fov={30} />
          <Cassette reduced={reduced} />
          <Ready slot="hero" onReady={onReady} />
        </View>,
        heroSlot,
      )}

      {createPortal(
        <View className="view-fill">
          <DefaultCamera position={[0, 0, 9]} fov={30} />
          <Reels sim={sim} reduced={reduced} />
          <Ready slot="reels" onReady={onReady} />
        </View>,
        reelsSlot,
      )}
    </>
  )
}
