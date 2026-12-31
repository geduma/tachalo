// Geduma Kids Library — Coloring paint engine.
//
// Keeps a single 1024x1024 paint layer. Freehand strokes, magic fill, eraser
// and Clear All are all undoable. Every undo step stores the changed
// rectangle's previous pixels, never a full-canvas copy.

export type PaintTool = 'pencil' | 'brush' | 'spray'
export type PaintSize = 's' | 'm' | 'l'

export interface PaintColor {
  r: number
  g: number
  b: number
  a: number
}

export interface ImageDataLike {
  width: number
  height: number
  data: Uint8ClampedArray
}

export interface UndoEntry {
  type: 'stroke' | 'fill' | 'eraser' | 'clear'
  rect: { x: number; y: number; w: number; h: number }
  prev: ImageDataLike
}



const WHITE: PaintColor = { r: 255, g: 255, b: 255, a: 255 }

// Internal canvas is always 1024x1024 (spec). SVG line art is 512x512 logical,
// so it rasterizes at 2x onto this layer.
export const CANVAS_SIZE = 1024

// Brush diameters in internal canvas pixels. Chosen so every tool+size
// combination yields a distinct, visible width (US-5).
const SIZE_PX: Record<PaintSize, number> = { s: 4, m: 8, l: 13 }

// Stroke width per tool+size. All 9 combinations are distinct:
//   pencil: s=4, m=8, l=13
//   brush:  s=6, m=11, l=17  (softer, slightly thicker than pencil)
//   spray:  s=10, m=14, l=19 (spread radius)
export function strokeWidth(tool: PaintTool, size: PaintSize): number {
  const base = SIZE_PX[size]
  if (tool === 'brush') return base + (size === 's' ? 2 : size === 'm' ? 3 : 4)
  if (tool === 'spray') return base + 6
  return base
}

export interface StrokeOptions {
  tool: PaintTool
  size: PaintSize
  color: PaintColor
  eraser?: boolean
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

function clampRect(rect: Rect, maxW: number, maxH: number): Rect {
  const x = Math.max(0, Math.min(rect.x, maxW - 1))
  const y = Math.max(0, Math.min(rect.y, maxH - 1))
  const w = Math.max(1, Math.min(rect.w, maxW - x))
  const h = Math.max(1, Math.min(rect.h, maxH - y))
  return { x, y, w, h }
}

function unionRect(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  const w = Math.max(a.x + a.w, b.x + b.w) - x
  const h = Math.max(a.y + a.h, b.y + b.h) - y
  return { x, y, w, h }
}

function rectsEqual(a: Rect, b: Rect): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h
}

interface StrokeSession {
  tool: PaintTool
  width: number
  color: PaintColor
  eraser: boolean
  lastX: number
  lastY: number
  dirty: Rect // full gesture rectangle (undo scope)
  frameDirty: Rect | null // painted since last display frame
  prev: ImageDataLike // original pixels of `dirty`
  prevRect: Rect
}

export class PaintEngine {
  readonly width: number
  readonly height: number
  readonly maxUndoSteps = 50

  private readonly pixels: Uint8ClampedArray
  private readonly history: UndoEntry[] = []
  private session: StrokeSession | null = null
  private pendingDisplay: { imageData: ImageDataLike; rect: Rect } | null = null

  constructor(width = CANVAS_SIZE, height = CANVAS_SIZE) {
    this.width = width
    this.height = height
    this.pixels = new Uint8ClampedArray(width * height * 4)
    this.fillRectPixels(0, 0, width, height, WHITE) // white paper
  }

  // Full snapshot, or a clipped rectangle of the current paint layer.
  getImageData(rect?: Rect): ImageDataLike {
    if (!rect) {
      return { width: this.width, height: this.height, data: this.pixels.slice() }
    }
    const safe = clampRect(rect, this.width, this.height)
    const out = new Uint8ClampedArray(safe.w * safe.h * 4)
    for (let row = 0; row < safe.h; row++) {
      const src = ((safe.y + row) * this.width + safe.x) * 4
      const dst = row * safe.w * 4
      out.set(this.pixels.subarray(src, src + safe.w * 4), dst)
    }
    return { width: safe.w, height: safe.h, data: out }
  }

  private putPixels(x: number, y: number, data: ImageDataLike): void {
    const safe = clampRect({ x, y, w: data.width, h: data.height }, this.width, this.height)
    for (let row = 0; row < safe.h; row++) {
      const src = row * data.width * 4
      const dst = ((safe.y + row) * this.width + safe.x) * 4
      this.pixels.set(data.data.subarray(src, src + safe.w * 4), dst)
    }
  }

  // Writes an aligned block of `w*h` pixels starting at (x, y).
  private writeBlock(x: number, y: number, w: number, h: number, color: PaintColor): void {
    const baseY = Math.max(0, y)
    const baseX = Math.max(0, x)
    const endY = Math.min(this.height, y + h)
    const endX = Math.min(this.width, x + w)
    const stride = this.width * 4
    for (let py = baseY; py < endY; py++) {
      const row = py * stride + baseX * 4
      for (let px = baseX; px < endX; px++) {
        const i = row + (px - baseX) * 4
        this.pixels[i] = color.r
        this.pixels[i + 1] = color.g
        this.pixels[i + 2] = color.b
        this.pixels[i + 3] = color.a
      }
    }
  }

  private stampCircle(cx: number, cy: number, radius: number, color: PaintColor): void {
    // Round the center so array indices stay integers (spray and segment
    // interpolation pass fractional coordinates).
    const cxR = Math.round(cx)
    const cyR = Math.round(cy)
    const r2 = radius * radius
    const minY = Math.max(0, cyR - radius)
    const maxY = Math.min(this.height, cyR + radius + 1)
    for (let py = minY; py < maxY; py++) {
      const dy = py - cyR
      const dxlim = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)))
      const minX = Math.max(0, cxR - dxlim)
      const maxX = Math.min(this.width, cxR + dxlim + 1)
      const row = py * this.width * 4 + minX * 4
      for (let px = minX; px < maxX; px++) {
        const i = row + (px - minX) * 4
        this.pixels[i] = color.r
        this.pixels[i + 1] = color.g
        this.pixels[i + 2] = color.b
        this.pixels[i + 3] = color.a
      }
    }
  }

  /** Spray tool: scattered small dots inside the radius instead of a solid stamp. */
  private sprayDots(cx: number, cy: number, radius: number, color: PaintColor): void {
    const count = Math.max(2, Math.floor(radius / 2))
    const dotR = Math.max(1, Math.floor(radius / 4))
    for (let k = 0; k < count; k++) {
      const angle = Math.random() * 2 * Math.PI
      const rho = Math.sqrt(Math.random()) * radius
      this.stampCircle(cx + Math.cos(angle) * rho, cy + Math.sin(angle) * rho, dotR, color)
    }
  }

  private drawPoint(x: number, y: number, session: StrokeSession): void {
    const r = Math.floor(session.width / 2)
    if (session.tool === 'spray') {
      this.sprayDots(x, y, r, session.color)
    } else {
      this.stampCircle(x, y, r, session.color)
    }
    const stamp = clampRect({ x: x - r, y: y - r, w: 2 * r + 1, h: 2 * r + 1 }, this.width, this.height)
    session.dirty = unionRect(session.dirty, stamp)
    session.frameDirty = session.frameDirty
      ? unionRect(session.frameDirty, stamp)
      : { ...stamp }
  }

  private drawSegment(x0: number, y0: number, x1: number, y1: number, session: StrokeSession): void {
    const r = Math.floor(session.width / 2)
    const dx = x1 - x0
    const dy = y1 - y0
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)))
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      const px = x0 + dx * t
      const py = y0 + dy * t
      if (session.tool === 'spray') {
        this.sprayDots(px, py, r, session.color)
      } else {
        this.stampCircle(px, py, r, session.color)
      }
    }
    const stamp = clampRect(
      {
        x: Math.min(x0, x1) - r,
        y: Math.min(y0, y1) - r,
        w: Math.abs(dx) + 2 * r + 1,
        h: Math.abs(dy) + 2 * r + 1,
      },
      this.width,
      this.height,
    )
    session.dirty = unionRect(session.dirty, stamp)
    session.frameDirty = session.frameDirty
      ? unionRect(session.frameDirty, stamp)
      : { ...stamp }
  }

  private pushUndo(entry: UndoEntry): void {
    this.history.push(entry)
    if (this.history.length > this.maxUndoSteps) this.history.shift()
  }

  beginStroke(x: number, y: number, options: StrokeOptions): void {
    const session = this.session
    if (session) this.cancelStroke()
    const width = strokeWidth(options.tool, options.size)
    const r = Math.floor(width / 2) + 1
    const dirty = clampRect({ x: x - r, y: y - r, w: 2 * r + 1, h: 2 * r + 1 }, this.width, this.height)
    this.session = {
      tool: options.tool,
      width,
      color: options.color,
      eraser: !!options.eraser,
      lastX: x,
      lastY: y,
      dirty,
      frameDirty: null,
      prev: this.getImageData(dirty),
      prevRect: { ...dirty },
    }
    this.drawPoint(x, y, this.session!)
  }

  addPoint(x: number, y: number): void {
    const session = this.session
    if (!session) return
    const r = Math.floor(session.width / 2)
    // Rectangle this segment will cover, before any paint is applied.
    const stamp = clampRect(
      {
        x: Math.min(session.lastX, x) - r,
        y: Math.min(session.lastY, y) - r,
        w: Math.abs(x - session.lastX) + 2 * r + 1,
        h: Math.abs(y - session.lastY) + 2 * r + 1,
      },
      this.width,
      this.height,
    )
    const newDirty = unionRect(session.dirty, stamp)
    if (!rectsEqual(newDirty, session.dirty)) {
      // Capture original pixels of the full new dirty rectangle BEFORE painting.
      // The newly added strip is still untouched (= original). Inside the old
      // dirty rectangle we restore original pixels from session.prev.
      const cur = this.getImageData(newDirty)
      const ox = session.prevRect.x - newDirty.x
      const oy = session.prevRect.y - newDirty.y
      for (let row = 0; row < session.prevRect.h; row++) {
        const src = row * session.prevRect.w * 4
        const dst = ((oy + row) * newDirty.w + ox) * 4
        cur.data.set(session.prev.data.subarray(src, src + session.prevRect.w * 4), dst)
      }
      session.prev = cur
      session.prevRect = { ...newDirty }
      session.dirty = newDirty
    }
    this.drawSegment(session.lastX, session.lastY, x, y, session)
    session.lastX = x
    session.lastY = y
    session.frameDirty = session.frameDirty
      ? unionRect(session.frameDirty, stamp)
      : { ...stamp }
  }

  endStroke(): { rect: Rect; type: UndoEntry['type'] } | null {
    const session = this.session
    if (!session) return null
    const entry: UndoEntry = {
      type: session.eraser ? 'eraser' : 'stroke',
      rect: { ...session.dirty },
      prev: session.prev,
    }
    this.pushUndo(entry)
    this.session = null
    this.pendingDisplay = { imageData: this.getImageData(entry.rect), rect: entry.rect }
    return { rect: entry.rect, type: entry.type }
  }

  cancelStroke(): void {
    const session = this.session
    if (!session) return
    this.putPixels(session.prevRect.x, session.prevRect.y, session.prev)
    this.session = null
  }

  /** Restores the last undo step and returns its dirty rectangle. */
  undo(): Rect | null {
    const entry = this.history.pop()
    if (!entry) return null
    this.putPixels(entry.rect.x, entry.rect.y, entry.prev)
    this.pendingDisplay = { imageData: this.getImageData(entry.rect), rect: entry.rect }
    return entry.rect
  }

  /** True while a pointer gesture is in progress (one active pointer). */
  isDrawing(): boolean {
    return this.session !== null
  }

  canUndo(): boolean {
    return this.history.length > 0
  }

  historyDepth(): number {
    return this.history.length
  }

  clearAll(): Rect {
    const rect = { x: 0, y: 0, w: this.width, h: this.height }
    const prev = this.getImageData(rect)
    this.fillRectPixels(0, 0, this.width, this.height, WHITE)
    this.pushUndo({ type: 'clear', rect, prev })
    this.pendingDisplay = { imageData: this.getImageData(rect), rect }
    return rect
  }

  /**
   * Replace the whole paint layer with `imageData`. Used to restore a saved
   * draft when the drawing is reopened. Undo history is intentionally NOT
   * restored: only the paint layer comes back.
   */
  restoreLayer(imageData: ImageDataLike): void {
    if (imageData.width !== this.width || imageData.height !== this.height) {
      throw new Error(
        `restoreLayer: expected ${this.width}x${this.height}, got ${imageData.width}x${imageData.height}`,
      )
    }
    this.pixels.set(imageData.data)
  }

  private fillRectPixels(x: number, y: number, w: number, h: number, color: PaintColor): void {
    this.writeBlock(x, y, w, h, color)
  }

  /**
   * Magic fill. Fills the connected non-line region around (x, y) and expands
   * up to 2 px under the line mask to avoid halos. Tapping on a line does
   * nothing (ok: false).
   */
  fill(x: number, y: number, color: PaintColor, mask: ImageDataLike): { ok: boolean; rect: Rect | null } {
    if (mask.width !== this.width || mask.height !== this.height) {
      return { ok: false, rect: null }
    }
    const sx = Math.min(this.width - 1, Math.max(0, Math.round(x)))
    const sy = Math.min(this.height - 1, Math.max(0, Math.round(y)))
    const start = sy * this.width + sx
    if (this.isMaskLine(mask.data, start * 4)) {
      return { ok: false, rect: null }
    }

    const visited = new Uint8Array(this.width * this.height)
    const queue: number[] = [start]
    visited[start] = 1
    let head = 0
    let minX = sx
    let minY = sy
    let maxX = sx
    let maxY = sy

    while (head < queue.length) {
      const idx = queue[head++]
      const cx = idx % this.width
      const cy = (idx - cx) / this.width
      if (cx > 0) {
        const nidx = idx - 1
        if (!visited[nidx] && !this.isMaskLine(mask.data, nidx * 4)) {
          visited[nidx] = 1
          queue.push(nidx)
          if (cx - 1 < minX) minX = cx - 1
          if (cy < minY) minY = cy
          if (cy > maxY) maxY = cy
        }
      }
      if (cx < this.width - 1) {
        const nidx = idx + 1
        if (!visited[nidx] && !this.isMaskLine(mask.data, nidx * 4)) {
          visited[nidx] = 1
          queue.push(nidx)
          if (cx + 1 > maxX) maxX = cx + 1
          if (cy < minY) minY = cy
          if (cy > maxY) maxY = cy
        }
      }
      if (cy > 0) {
        const nidx = idx - this.width
        if (!visited[nidx] && !this.isMaskLine(mask.data, nidx * 4)) {
          visited[nidx] = 1
          queue.push(nidx)
          if (cx < minX) minX = cx
          if (cx > maxX) maxX = cx
          if (cy - 1 < minY) minY = cy - 1
        }
      }
      if (cy < this.height - 1) {
        const nidx = idx + this.width
        if (!visited[nidx] && !this.isMaskLine(mask.data, nidx * 4)) {
          visited[nidx] = 1
          queue.push(nidx)
          if (cx < minX) minX = cx
          if (cx > maxX) maxX = cx
          if (cy + 1 > maxY) maxY = cy + 1
        }
      }
    }

    // Expand up to 2 px under the line: every line pixel within 2 px of the
    // filled region gets colored too, so the fill tucks under the line art.
    const dilation: number[] = []
    for (let py = minY; py <= maxY; py++) {
      const rowBase = py * this.width
      for (let px = minX; px <= maxX; px++) {
        const idx = rowBase + px
        if (!visited[idx]) continue
        let boundary = false
        if (px > 0 && !visited[idx - 1]) boundary = true
        else if (px < this.width - 1 && !visited[idx + 1]) boundary = true
        else if (py > 0 && !visited[idx - this.width]) boundary = true
        else if (py < this.height - 1 && !visited[idx + this.width]) boundary = true
        if (!boundary) continue
        for (let dy = -2; dy <= 2; dy++) {
          const qy = py + dy
          if (qy < 0 || qy >= this.height) continue
          for (let dx = -2; dx <= 2; dx++) {
            const qx = px + dx
            if (qx < 0 || qx >= this.width) continue
            const qidx = qy * this.width + qx
            if (this.isMaskLine(mask.data, qidx * 4)) dilation.push(qidx)
          }
        }
      }
    }

    let dilMinX = minX, dilMinY = minY, dilMaxX = maxX, dilMaxY = maxY
    for (const qidx of dilation) {
      const qx = qidx % this.width
      const qy = (qidx - qx) / this.width
      if (qx < dilMinX) dilMinX = qx
      if (qx > dilMaxX) dilMaxX = qx
      if (qy < dilMinY) dilMinY = qy
      if (qy > dilMaxY) dilMaxY = qy
    }

    const paintRect = clampRect(
      { x: minX, y: minY, w: dilMaxX - minX + 1, h: dilMaxY - minY + 1 },
      this.width,
      this.height,
    )
    const prev = this.getImageData(paintRect)

    // Paint the filled region.
    const stride = this.width * 4
    for (let py = minY; py <= maxY; py++) {
      const row = py * stride
      for (let px = minX; px <= maxX; px++) {
        const idx = py * this.width + px
        if (!visited[idx]) continue
        const i = row + px * 4
        this.pixels[i] = color.r
        this.pixels[i + 1] = color.g
        this.pixels[i + 2] = color.b
        this.pixels[i + 3] = color.a
      }
    }
    // Paint the under-line expansion.
    for (const qidx of dilation) {
      const i = qidx * 4
      this.pixels[i] = color.r
      this.pixels[i + 1] = color.g
      this.pixels[i + 2] = color.b
      this.pixels[i + 3] = color.a
    }

    this.pushUndo({ type: 'fill', rect: paintRect, prev })
    this.pendingDisplay = { imageData: this.getImageData(paintRect), rect: paintRect }
    return { ok: true, rect: paintRect }
  }

  /** Next display frame to copy onto the on-screen canvas, or null. */
  takeDisplayFrame(): { imageData: ImageDataLike; rect: Rect } | null {
    const frame = this.pendingDisplay
    if (frame) {
      this.pendingDisplay = null
      return frame
    }
    const session = this.session
    if (!session || !session.frameDirty) return null
    const rect = { ...session.frameDirty }
    session.frameDirty = null
    return { imageData: this.getImageData(rect), rect }
  }

  private isMaskLine(data: Uint8ClampedArray, offset: number): boolean {
    const a = data[offset + 3]
    if (a < 128) return false
    return data[offset] < 128 && data[offset + 1] < 128 && data[offset + 2] < 128
  }
}
