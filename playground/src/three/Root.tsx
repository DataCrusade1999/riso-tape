import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  type WebGLRenderer,
} from 'three'
import { createRoot, events, extend, type ReconcilerRoot, type RenderProps, type RootState } from '@react-three/fiber'

// <Canvas> calls extend(THREE) with the whole namespace, which keeps all of three in the bundle.
// Register only the classes the scene uses as JSX intrinsics.
extend({ Color, ExtrudeGeometry, Group, Mesh, PerspectiveCamera, PlaneGeometry })

class Boundary extends Component<{ onError: (e: unknown) => void; children: ReactNode }> {
  componentDidCatch(error: unknown) {
    this.props.onError(error)
  }
  static getDerivedStateFromError() {
    return {}
  }
  render() {
    return this.props.children
  }
}

interface RootProps {
  /** Pointer events are read from this element instead of the canvas. */
  eventSource: HTMLElement
  frameloop: 'always' | 'demand' | 'never'
  onCreated: (gl: WebGLRenderer) => void
  children: ReactNode
}

/** Stand-in for R3F's <Canvas>: a canvas filling its fixed parent, driven by createRoot. */
export default function Root({ eventSource, frameloop, onCreated, children }: RootProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sizeRef = useRef({ width: 0, height: 0, top: 0, left: 0 })
  const [error, setError] = useState<unknown>(null)
  if (error) throw error

  const latest = useRef({ eventSource, frameloop, onCreated, children })
  const sync = useRef<() => void>(() => {})
  // One root per canvas. StrictMode runs this effect twice (mount, cleanup, mount); creating a
  // second root on the same canvas made R3F log "createRoot should only be called once!", so
  // the cleanup defers the unmount and a remount in the same tick takes the root back.
  const rootRef = useRef<{ root: ReconcilerRoot<HTMLCanvasElement>; state: RootState | null; unmount?: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const held = rootRef.current
    if (held?.unmount !== undefined) clearTimeout(held.unmount)
    const entry = held ?? { root: createRoot(canvas), state: null }
    entry.unmount = undefined
    rootRef.current = entry
    const { root } = entry
    const apply = () => {
      const size = sizeRef.current
      if (size.width <= 0 || size.height <= 0) return
      const cur = latest.current
      const config: RenderProps<HTMLCanvasElement> = {
        gl: { antialias: true, alpha: true, powerPreference: 'low-power' },
        events,
        flat: true,
        dpr: [1, 1.5],
        frameloop: cur.frameloop,
        size,
        onCreated: (state: RootState) => {
          entry.state = state
          // Pointer position is read from the page root in client coordinates, as <Canvas eventSource eventPrefix="client"> does.
          state.events.connect?.(cur.eventSource)
          state.setEvents({
            compute: (event, s) => {
              s.pointer.set((event.clientX / s.size.width) * 2 - 1, -(event.clientY / s.size.height) * 2 + 1)
              s.raycaster.setFromCamera(s.pointer, s.camera)
            },
          })
          cur.onCreated(state.gl)
        },
      }
      root.configure(config).then(
        () => root.render(<Boundary onError={setError}>{cur.children}</Boundary>),
        setError,
      )
    }
    sync.current = apply
    const measure = () => {
      const r = canvas.parentElement!.getBoundingClientRect()
      sizeRef.current = { width: r.width, height: r.height, top: r.top, left: r.left }
      apply()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(canvas.parentElement!)
    measure()
    return () => {
      ro.disconnect()
      sync.current = () => {}
      entry.unmount = window.setTimeout(() => {
        // Pointer listeners sit on the page root, not the canvas, so take them off explicitly.
        entry.state?.events.disconnect?.()
        root.unmount()
        rootRef.current = null
      })
    }
  }, [])

  // Every render pushes the latest props into the root, as <Canvas> does.
  useEffect(() => {
    latest.current = { eventSource, frameloop, onCreated, children }
    sync.current()
  })

  return <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
}
