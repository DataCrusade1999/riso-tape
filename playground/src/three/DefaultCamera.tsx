import { useLayoutEffect, useRef } from 'react'
import type { PerspectiveCamera } from 'three'
import { useThree } from '@react-three/fiber'

/** Local stand-in for drei's <PerspectiveCamera makeDefault>. View sets the aspect from its slot each frame. */
export default function DefaultCamera({ position, fov }: { position: [number, number, number]; fov: number }) {
  const ref = useRef<PerspectiveCamera>(null)
  const set = useThree((s) => s.set)
  const get = useThree((s) => s.get)
  useLayoutEffect(() => {
    const cam = ref.current!
    const old = get().camera
    cam.updateProjectionMatrix()
    set(() => ({ camera: cam }))
    return () => set(() => ({ camera: old }))
  }, [set, get])
  return <perspectiveCamera ref={ref} position={position} fov={fov} />
}
