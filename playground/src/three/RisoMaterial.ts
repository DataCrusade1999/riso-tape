import { useEffect, useState } from 'react'
// The public ./three export of the core package, consumed the way any app would (built by CI's playground job).
import { RisoMaterial, type RisoMaterialParameters } from '../../../packages/core/dist/three/index.js'

export const INK = {
  paper: '#f1f2ee',
  blue: '#0078bf',
  pink: '#ff48b0',
  navy: '#1d2340',
} as const

/** Create a RisoMaterial once per component and dispose it on unmount. The playground keeps its 2px dither cell; the package default is 6px. */
export function useRiso(params: RisoMaterialParameters): RisoMaterial {
  // Params are static per call site, so they are read once.
  const [mat] = useState(() => new RisoMaterial({ dot: 2, ...params }))
  useEffect(() => () => mat.dispose(), [mat])
  return mat
}
