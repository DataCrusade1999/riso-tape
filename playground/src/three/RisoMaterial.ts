import { useEffect, useState } from 'react'
import {
  Color,
  FrontSide,
  MultiplyBlending,
  NormalBlending,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type Side,
  type WebGLRenderer,
} from 'three'

export const INK = {
  paper: '#f1f2ee',
  blue: '#0078bf',
  pink: '#ff48b0',
  navy: '#1d2340',
} as const

export interface RisoParams {
  /** Main ink colour. */
  ink: string
  /** Ink for the dither dots in shaded areas (solid mode) . Defaults to the main ink. */
  shade?: string
  /** Overprint: multiply onto whatever is already in the view (paper or other ink). */
  multiply?: boolean
  /** Halftone mode: print only the dots, leave the rest unprinted. Otherwise a solid fill with shade dots. */
  halftone?: boolean
  /** Fixed shade amount 0..1 instead of lighting. */
  tone?: number
  /** How strongly lighting darkens the surface, 0..2. */
  density?: number
  /** Misregistration of this plate in css px (x right, y up). */
  offsetPx?: [number, number]
  /** Dither cell size in css px. */
  dot?: number
  side?: Side
}

const vertexShader = /* glsl */ `
  uniform vec2 uOffsetPx;
  uniform vec2 uViewport;
  varying vec3 vN;
  void main() {
    vN = normalize(normalMatrix * normal);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Misregistration: shift the plate by a few css px in clip space.
    p.xy += (uOffsetPx * 2.0 / uViewport) * p.w;
    gl_Position = p;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uShade;
  uniform vec3 uLightDir;
  uniform float uDensity;
  uniform float uHalftone;
  uniform float uTone;
  uniform float uDot;
  uniform float uDpr;
  varying vec3 vN;

  // Ordered dither: Bayer matrix from the recursive 2x2 construction, values in [0,1).
  float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    float lit = dot(normalize(vN), uLightDir) * 0.5 + 0.5;
    float dark = uTone >= 0.0 ? uTone : clamp((1.0 - lit) * uDensity, 0.0, 1.0);
    float t = bayer8(gl_FragCoord.xy / (uDot * uDpr));
    vec3 col = uInk;
    if (uHalftone > 0.5) {
      if (dark <= t) discard;
    } else if (dark > t) {
      col = uShade;
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

const viewport = new Vector4()

/**
 * One printing plate. Flat and unlit-looking: lighting only decides how many
 * dither dots are printed, never a smooth gradient.
 */
export class RisoMaterial extends ShaderMaterial {
  constructor(p: RisoParams) {
    super({
      uniforms: {
        uInk: { value: new Color(p.ink) },
        uShade: { value: new Color(p.shade ?? p.ink) },
        uLightDir: { value: new Vector3(-0.35, 0.55, 0.8).normalize() },
        uDensity: { value: p.density ?? 1 },
        uHalftone: { value: p.halftone ? 1 : 0 },
        uTone: { value: p.tone ?? -1 },
        uDot: { value: p.dot ?? 2 },
        uDpr: { value: 1 },
        uOffsetPx: { value: new Vector2(...(p.offsetPx ?? [0, 0])) },
        uViewport: { value: new Vector2(1, 1) },
      },
      vertexShader,
      fragmentShader,
      side: p.side ?? FrontSide,
      transparent: !!p.multiply,
      blending: p.multiply ? MultiplyBlending : NormalBlending,
      premultipliedAlpha: !!p.multiply,
    })
  }

  /** Each View has its own viewport size, and the pixel ratio can change, so refresh both before drawing. */
  override onBeforeRender(renderer: WebGLRenderer) {
    renderer.getViewport(viewport)
    this.uniforms.uViewport.value.set(Math.max(viewport.z, 1), Math.max(viewport.w, 1))
    this.uniforms.uDpr.value = renderer.getPixelRatio()
  }
}


/** Create a RisoMaterial once per component and dispose it on unmount. */
export function useRiso(params: RisoParams): RisoMaterial {
  // Params are static per call site, so they are read once.
  const [mat] = useState(() => new RisoMaterial(params))
  useEffect(() => () => mat.dispose(), [mat])
  return mat
}
