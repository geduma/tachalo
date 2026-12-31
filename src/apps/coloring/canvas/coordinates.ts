// Kids Library — Pointer-to-canvas coordinate mapping (H7 US-5).

export interface DOMRectLike {
  left: number
  top: number
  width: number
  height: number
}

function clampRounded(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(max, Math.max(0, Math.round(value)))
}

/**
 * Maps viewport client coordinates to internal canvas coordinates.
 * When `rotated` is true, the canvas lives inside a wrapper rotated clockwise
 * by 90deg (translateX(100vw) rotate(90deg)), so screen offsets relative to the
 * bounding-box center map back to local canvas offsets before scaling.
 */
export function clientToCanvasPoint(
  clientX: number,
  clientY: number,
  rect: DOMRectLike,
  rotated: boolean,
  internalWidth = 1024,
  internalHeight = internalWidth,
): { x: number; y: number } {
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const lx = rotated ? clientY - cy : clientX - rect.left
  const ly = rotated ? -(clientX - cx) : clientY - rect.top
  const denomX = rotated ? rect.height : rect.width
  const denomY = rotated ? rect.width : rect.height
  const baseX = rotated ? rect.height / 2 : 0
  const baseY = rotated ? rect.width / 2 : 0

  return {
    x:
      denomX > 0
        ? clampRounded(((lx + baseX) * internalWidth) / denomX, internalWidth)
        : 0,
    y:
      denomY > 0
        ? clampRounded(((ly + baseY) * internalHeight) / denomY, internalHeight)
        : 0,
  }
}
