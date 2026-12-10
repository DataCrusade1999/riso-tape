// The capability gate. Imports nothing from three, so an app can call it in its main bundle and
// lazy-load three only when it passes.

export interface CanRender3DOptions {
  /** Narrowest viewport, in CSS px, that gets 3D. Default 900 (the `breakpoint.md` token). */
  minWidth?: number;
}

interface NavigatorHints {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
}

function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * True when this device should get 3D: a wide viewport, a fine pointer that can hover, no reduced
 * motion, no Save-Data, at least 4 GB of memory and 4 cores where the browser reports them, and
 * WebGL2. False on the server. Check it once, before importing three; when it fails, keep the 2D
 * build.
 */
export function canRender3D({ minWidth = 900 }: CanRender3DOptions = {}): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  const mq = (q: string) => window.matchMedia(q).matches;
  if (!mq(`(min-width: ${minWidth}px)`)) return false;
  if (!mq("(pointer: fine)") || !mq("(hover: hover)")) return false;
  if (mq("(prefers-reduced-motion: reduce)")) return false;
  const nav = navigator as Navigator & NavigatorHints;
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) return false;
  return hasWebGL2();
}
