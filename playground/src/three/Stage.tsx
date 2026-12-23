import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useFrame, useThree } from '@react-three/fiber'
import { View } from '@react-three/drei'
import { setConsoleFunction } from 'three'
import DefaultCamera from './DefaultCamera'
import { useDocumentHidden } from '../capability'
import Root from './Root'

// R3F 9.8 (the latest) still creates a THREE.Clock for its frame loop, and three r183+ warns that
// Clock is deprecated on every root. Drop that one message; every other three log goes through.
setConsoleFunction((type: 'log' | 'warn' | 'error', message: string, ...params: unknown[]) => {
  if (type === 'warn' && message.startsWith('THREE.Clock: This module has been deprecated')) return
  console[type](message, ...params)
})

export interface StageProps {
  /** Page root: pointer events are read from here, so HTML and 3D share one event surface. */
  eventSource: HTMLElement
  reduced: boolean
  /** A slot has drawn, so the canvas can fade in over the flat builds. */
  shown: boolean
  onReady: (slot: string) => void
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

/** True while any slot is within 200px of the screen. */
function useNear(targets: HTMLElement[]): boolean {
  const [near, setNear] = useState(true)
  useEffect(() => {
    const seen = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target)
          else seen.delete(e.target)
        }
        setNear(seen.size > 0)
      },
      { rootMargin: '200px' },
    )
    targets.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [targets])
  return near
}

/** The page's one canvas, fixed over it. It runs only while a slot is near the screen and the tab is visible. */
export function Stage({ eventSource, reduced, shown, onFail, slots, children }: Omit<StageProps, 'onReady'> & { slots: HTMLElement[]; children: ReactNode }) {
  const hidden = useDocumentHidden()
  const [targets] = useState(() => [eventSource, ...slots])
  const [watched] = useState(slots)
  const near = useNear(watched)
  const still = reduced || !near
  // R3F drops the context itself after an unmount, so a lost one counts only while the canvas is up.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  return (
    <>
      <div className="canvas-layer" data-shown={shown} aria-hidden="true">
        <Root
          eventSource={eventSource}
          frameloop={hidden ? 'never' : still ? 'demand' : 'always'}
          onCreated={(gl) => gl.domElement.addEventListener('webglcontextlost', () => mounted.current && onFail())}
        >
          <View.Port />
          {still && <RedrawOnScroll targets={targets} />}
        </Root>
      </div>
      {children}
    </>
  )
}

/** Reports once the View has drawn a couple of frames, so the flat build is not hidden too early. */
function Ready({ name, onReady }: { name: string; onReady: (slot: string) => void }) {
  const frames = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useFrame(() => {
    frames.current++
    if (frames.current === 2) onReady(name)
    else if (frames.current < 2) invalidate()
  })
  return null
}

interface SlotViewProps {
  name: string
  /** drei's HTML View tracks its own div, so each View is portalled into its slot and fills it. */
  slot: HTMLElement
  camera: { position: [number, number, number]; fov: number }
  onReady: (slot: string) => void
  children: ReactNode
}

export function SlotView({ name, slot, camera, onReady, children }: SlotViewProps) {
  return createPortal(
    <View className="view-fill">
      <DefaultCamera {...camera} />
      {children}
      <Ready name={name} onReady={onReady} />
    </View>,
    slot,
  )
}
