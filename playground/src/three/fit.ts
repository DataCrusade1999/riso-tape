import type { RefObject } from 'react'
import type { Group, PerspectiveCamera } from 'three'
import { useFrame } from '@react-three/fiber'

/** Shrinks a group until `span` units fit across its slot. The View sets the camera's aspect, so it runs each frame. */
export function useFitWidth(group: RefObject<Group | null>, span: number) {
  useFrame(({ camera }) => {
    const { aspect, fov, position } = camera as PerspectiveCamera
    group.current?.scale.setScalar(Math.min(1, (2 * position.z * Math.tan((fov * Math.PI) / 360) * aspect) / span))
  })
}
