import {
  Color,
  FrontSide,
  MultiplyBlending,
  NormalBlending,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type ColorRepresentation,
  type Side,
  type WebGLRenderer,
} from "three";

/** Defaults from the tokens: `ink.blue` and `dither.shader.cell` (a test keeps them in step). */
export const RISO_DEFAULT_INK = "#0078bf";
export const RISO_DEFAULT_DOT = 2;

export interface RisoMaterialParameters {
  /** Main ink. Default: the token blue. */
  ink?: ColorRepresentation;
  /** Ink of the dither dots in shaded areas (solid mode). Default: none, the dots follow the ink, so none show. */
  shade?: ColorRepresentation | null;
  /** Overprint: multiply onto whatever is already drawn (paper or another ink). */
  multiply?: boolean;
  /** Print only the dots and leave the rest unprinted. Otherwise a solid fill with shade dots. */
  halftone?: boolean;
  /** Fixed shade amount 0..1 instead of lighting; null uses the lighting. */
  tone?: number | null;
  /** How strongly lighting darkens the surface, 0..2. Default 1. */
  density?: number;
  /** Misregistration of this plate in CSS px, x right and y up. */
  offset?: [number, number];
  /** Dither cell in CSS px; multiplied by the renderer's pixel ratio. Default 2; 6 prints a bold pattern that suits large objects. */
  dot?: number;
  /** Direction the shading light comes from, in view space. Normalised. */
  lightDirection?: [number, number, number];
  side?: Side;
}

const vertexShader = /* glsl */ `
  uniform vec2 uOffsetPx;
  uniform vec2 uViewport;
  varying vec3 vN;
  void main() {
    vN = normalize(normalMatrix * normal);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Misregistration: shift the plate by a few CSS px in clip space.
    p.xy += (uOffsetPx * 2.0 / uViewport) * p.w;
    gl_Position = p;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uShade;
  uniform float uShadeOwn;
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
      col = uShadeOwn > 0.5 ? uShade : uInk;
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const viewport = new Vector4();

/**
 * One printing plate: a flat ink where lighting decides only how many dither dots print, never a
 * smooth gradient. A plain three.js material, so it works on any geometry, in plain three or in
 * React Three Fiber (`extend({ RisoMaterial })`, then `<risoMaterial ink="#ff48b0" multiply />`).
 */
export class RisoMaterial extends ShaderMaterial {
  readonly isRisoMaterial = true as const;

  constructor(parameters: RisoMaterialParameters = {}) {
    const ink = new Color(parameters.ink ?? RISO_DEFAULT_INK);
    super({
      uniforms: {
        uInk: { value: ink },
        uShade: { value: new Color(parameters.shade ?? ink) },
        uShadeOwn: { value: parameters.shade == null ? 0 : 1 },
        uLightDir: { value: new Vector3(...(parameters.lightDirection ?? [-0.35, 0.55, 0.8])).normalize() },
        uDensity: { value: parameters.density ?? 1 },
        uHalftone: { value: parameters.halftone ? 1 : 0 },
        uTone: { value: parameters.tone ?? -1 },
        uDot: { value: parameters.dot ?? RISO_DEFAULT_DOT },
        uDpr: { value: 1 },
        uOffsetPx: { value: new Vector2(...(parameters.offset ?? [0, 0])) },
        uViewport: { value: new Vector2(1, 1) },
      },
      vertexShader,
      fragmentShader,
      side: parameters.side ?? FrontSide,
    });
    this.multiply = parameters.multiply ?? false;
  }

  /** Main ink. Change it in place: `material.ink.set("#ff48b0")`. */
  get ink(): Color {
    return this.uniforms.uInk!.value;
  }
  /**
   * Ink of the shade dots in solid mode, or null while they follow the ink. Assign to change it
   * (`material.shade = "#1d2340"`, or `null` to follow the ink again), so R3F's `shade` prop works
   * whether or not the ink changes later.
   */
  get shade(): Color | null {
    return this.uniforms.uShadeOwn!.value > 0.5 ? this.uniforms.uShade!.value : null;
  }
  set shade(color: ColorRepresentation | null) {
    if (color != null) this.uniforms.uShade!.value.set(color);
    this.uniforms.uShadeOwn!.value = color == null ? 0 : 1;
  }
  /** Misregistration in CSS px. */
  get offset(): Vector2 {
    return this.uniforms.uOffsetPx!.value;
  }
  /** Light direction in view space; normalise after changing it. */
  get lightDirection(): Vector3 {
    return this.uniforms.uLightDir!.value;
  }

  get multiply(): boolean {
    return this.blending === MultiplyBlending;
  }
  set multiply(on: boolean) {
    this.blending = on ? MultiplyBlending : NormalBlending;
    this.transparent = on;
    this.premultipliedAlpha = on;
    this.needsUpdate = true;
  }

  get halftone(): boolean {
    return this.uniforms.uHalftone!.value > 0.5;
  }
  set halftone(on: boolean) {
    this.uniforms.uHalftone!.value = on ? 1 : 0;
  }

  get tone(): number | null {
    const t = this.uniforms.uTone!.value;
    return t < 0 ? null : t;
  }
  set tone(t: number | null) {
    this.uniforms.uTone!.value = t ?? -1;
  }

  get density(): number {
    return this.uniforms.uDensity!.value;
  }
  set density(d: number) {
    this.uniforms.uDensity!.value = d;
  }

  get dot(): number {
    return this.uniforms.uDot!.value;
  }
  set dot(px: number) {
    this.uniforms.uDot!.value = px;
  }

  /** Each viewport (a drei View, a scissor) has its own size, and the pixel ratio can change, so refresh both before drawing. */
  override onBeforeRender(renderer: WebGLRenderer): void {
    renderer.getViewport(viewport);
    this.uniforms.uViewport!.value.set(Math.max(viewport.z, 1), Math.max(viewport.w, 1));
    this.uniforms.uDpr!.value = renderer.getPixelRatio();
  }
}
