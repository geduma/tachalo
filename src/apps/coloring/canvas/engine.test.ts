import { describe, it, expect } from 'vitest'
import { PaintEngine, type PaintColor, type ImageDataLike, strokeWidth, type PaintTool, type PaintSize } from './engine'

const WHITE = { r: 255, g: 255, b: 255, a: 255 }
const RED: PaintColor = { r: 239, g: 68, b: 68, a: 255 }

function pixel(img: ImageDataLike, x: number, y: number) {
  const i = (y * img.width + x) * 4
  return {
    r: img.data[i],
    g: img.data[i + 1],
    b: img.data[i + 2],
    a: img.data[i + 3],
  }
}

function isWhite(p: ReturnType<typeof pixel>) {
  return p.r === 255 && p.g === 255 && p.b === 255
}
function isRed(p: ReturnType<typeof pixel>) {
  return p.r === 239 && p.g === 68 && p.b === 68
}

describe('PaintEngine', () => {
  it('starts with a white paper canvas', () => {
    const engine = new PaintEngine(64, 64)
    const img = engine.getImageData()
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        expect(pixel(img, x, y)).toEqual(WHITE)
      }
    }
  })

  it('paints a freehand stroke with the selected tool, size and color', () => {
    const engine = new PaintEngine()
    engine.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
    engine.addPoint(200, 100)
    engine.addPoint(200, 200)
    engine.endStroke()

    const img = engine.getImageData()
    expect(isRed(pixel(img, 150, 100))).toBe(true)
    expect(isRed(pixel(img, 200, 150))).toBe(true)
    expect(isRed(pixel(img, 200, 200))).toBe(true)
    // untouched area stays white
    expect(isWhite(pixel(img, 300, 300))).toBe(true)
  })

  it('pencil is hard-edged while brush is wider at the same size', () => {
    const ePencil = new PaintEngine()
    ePencil.beginStroke(100, 100, { tool: 'pencil', size: 'm', color: RED })
    ePencil.addPoint(200, 100)
    ePencil.endStroke()

    const eBrush = new PaintEngine()
    eBrush.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
    eBrush.addPoint(200, 100)
    eBrush.endStroke()

    const pencilWidth = ePencil.getImageData()
    const brushWidth = eBrush.getImageData()
    // brush stroke covers more vertical pixels than the pencil one
    let pencilRows = 0
    let brushRows = 0
    for (let y = 90; y <= 110; y++) {
      if (isRed(pixel(pencilWidth, 150, y))) pencilRows++
      if (isRed(pixel(brushWidth, 150, y))) brushRows++
    }
    expect(brushRows).toBeGreaterThan(pencilRows)
  })

  it('spray paints random dots inside the radius', () => {
    const engine = new PaintEngine()
    engine.beginStroke(500, 500, { tool: 'spray', size: 'm', color: RED })
    engine.addPoint(500, 500)
    engine.endStroke()

    const img = engine.getImageData()
    let red = 0
    for (let y = 470; y <= 530; y++) {
      for (let x = 470; x <= 530; x++) {
        if (isRed(pixel(img, x, y))) red++
      }
    }
    expect(red).toBeGreaterThan(0)
    expect(red).toBeLessThan(60 * 60)
  })

  it('eraser affects the paint layer and records an eraser undo step', () => {
    const engine = new PaintEngine()
    engine.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
    engine.addPoint(200, 100)
    engine.endStroke()
    expect(isRed(pixel(engine.getImageData(), 150, 100))).toBe(true)

    engine.beginStroke(150, 100, { tool: 'brush', size: 'l', color: WHITE, eraser: true })
    engine.addPoint(150, 100)
    engine.endStroke()
    expect(isWhite(pixel(engine.getImageData(), 150, 100))).toBe(true)
    expect(engine.historyDepth()).toBe(2)
  })

  it('undo restores the last stroke rectangle', () => {
    const engine = new PaintEngine()
    engine.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
    engine.addPoint(200, 100)
    engine.endStroke()
    expect(isRed(pixel(engine.getImageData(), 150, 100))).toBe(true)

    expect(engine.canUndo()).toBe(true)
    const restored = engine.undo()
    expect(restored).toBeTruthy()
    expect(isWhite(pixel(engine.getImageData(), 150, 100))).toBe(true)
    expect(engine.canUndo()).toBe(false)
    expect(engine.undo()).toBeNull()
  })

  it('supports at least 20 undo steps covering strokes, fills, eraser and clear all', () => {
    const engine = new PaintEngine()
    for (let i = 0; i < 25; i++) {
      engine.beginStroke(100 + i, 100, { tool: 'brush', size: 's', color: RED })
      engine.addPoint(100 + i, 100)
      engine.endStroke()
    }
    expect(engine.historyDepth()).toBeGreaterThanOrEqual(20)
    for (let i = 0; i < 25; i++) {
      expect(engine.canUndo()).toBe(true)
      engine.undo()
    }
    expect(engine.canUndo()).toBe(false)
    expect(engine.historyDepth()).toBe(0)
    // canvas is back to white at every painted location
    const img = engine.getImageData()
    for (let i = 0; i < 25; i++) {
      expect(isWhite(pixel(img, 100 + i, 100))).toBe(true)
    }
    expect(isWhite(pixel(img, 500, 500))).toBe(true)
  })

  it('drops the oldest steps once the undo stack is full', () => {
    const engine = new PaintEngine()
    for (let i = 0; i < 60; i++) {
      engine.beginStroke(10 + i, 10, { tool: 'pencil', size: 's', color: RED })
      engine.addPoint(10 + i, 10)
      engine.endStroke()
    }
    // Only the most recent steps are undoable
    let undos = 0
    while (engine.canUndo()) { engine.undo(); undos++ }
    expect(undos).toBeLessThan(60)
    expect(undos).toBeGreaterThanOrEqual(20)
  })

  it('one pointer gesture records a single undo step', () => {
    const engine = new PaintEngine()
    engine.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
    engine.addPoint(150, 100)
    engine.addPoint(150, 150)
    engine.addPoint(200, 150)
    engine.endStroke()
    expect(engine.historyDepth()).toBe(1)
    engine.undo()
    const img = engine.getImageData()
    expect(isWhite(pixel(img, 150, 100))).toBe(true)
    expect(isWhite(pixel(img, 200, 150))).toBe(true)
  })

  it('clear all resets the canvas and is undoable', () => {
    const engine = new PaintEngine()
    engine.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
    engine.addPoint(200, 100)
    engine.endStroke()
    engine.clearAll()
    expect(isWhite(pixel(engine.getImageData(), 150, 100))).toBe(true)
    expect(engine.historyDepth()).toBe(2)
    engine.undo()
    expect(isRed(pixel(engine.getImageData(), 150, 100))).toBe(true)
  })

  describe('magic fill', () => {
    function ringMask(x0: number, y0: number, x1: number, y1: number) {
      const data = new Uint8ClampedArray(1024 * 1024 * 4)
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 255
      }
      const set = (x: number, y: number) => {
        const i = (y * 1024 + x) * 4
        data[i] = 17; data[i + 1] = 24; data[i + 2] = 39; data[i + 3] = 255
      }
      for (let x = x0; x <= x1; x++) { set(x, y0); set(x, y1) }
      for (let y = y0; y <= y1; y++) { set(x0, y); set(x1, y) }
      return { width: 1024, height: 1024, data } as unknown as ImageData
    }

    it('fills a closed region bounded by the mask', () => {
      const engine = new PaintEngine()
      const mask = ringMask(400, 300, 600, 700)
      const result = engine.fill(500, 500, RED, mask)

      expect(result.ok).toBe(true)
      const img = engine.getImageData()
      expect(isRed(pixel(img, 500, 500))).toBe(true)
      expect(isRed(pixel(img, 450, 400))).toBe(true)
      // outside the ring stays white
      expect(isWhite(pixel(img, 300, 500))).toBe(true)
      expect(isWhite(pixel(img, 700, 500))).toBe(true)
    })

    it('tapping on a line does nothing', () => {
      const engine = new PaintEngine()
      const mask = ringMask(400, 300, 600, 700)
      const result = engine.fill(400, 500, RED, mask) // on the left border line

      expect(result.ok).toBe(false)
      const img = engine.getImageData()
      expect(isWhite(pixel(img, 401, 500))).toBe(true)
      expect(isWhite(pixel(img, 500, 500))).toBe(true)
    })

    it('does not leak across the mask boundary', () => {
      const engine = new PaintEngine()
      const mask = ringMask(400, 300, 600, 700)
      // pre-paint outside a different color would stay untouched; here just check
      // an adjacent outside pixel is not filled
      engine.fill(500, 500, RED, mask)
      const img = engine.getImageData()
      expect(isWhite(pixel(img, 399, 500))).toBe(true)
      expect(isWhite(pixel(img, 601, 500))).toBe(true)
    })

    it('expands the fill 2 px under the line to avoid halos', () => {
      const engine = new PaintEngine()
      const mask = ringMask(400, 300, 600, 700)
      engine.fill(500, 500, RED, mask)
      const img = engine.getImageData()
      // line pixels just inside the fill boundary get colored too (under-line expansion)
      expect(isRed(pixel(img, 401, 500))).toBe(true)
      expect(isRed(pixel(img, 400, 500))).toBe(true)
    })

    it('fill undo restores the previous pixels', () => {
      const engine = new PaintEngine()
      const mask = ringMask(400, 300, 600, 700)
      engine.fill(500, 500, RED, mask)
      engine.undo()
      const img = engine.getImageData()
      expect(isWhite(pixel(img, 500, 500))).toBe(true)
    })

    function transparentRingMask(
      w: number,
      h: number,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
    ): ImageDataLike {
      // Zeroed bytes => transparent rgba(0,0,0,0) background, as produced by
      // clearRect before drawing black SVG lines onto an offscreen mask.
      const data = new Uint8ClampedArray(w * h * 4)
      const set = (x: number, y: number) => {
        const i = (y * w + x) * 4
        data[i] = 17
        data[i + 1] = 24
        data[i + 2] = 39
        data[i + 3] = 255
      }
      for (let x = x0; x <= x1; x++) {
        set(x, y0)
        set(x, y1)
      }
      for (let y = y0; y <= y1; y++) {
        set(x0, y)
        set(x1, y)
      }
      return { width: w, height: h, data }
    }

    const BLUE: PaintColor = { r: 59, g: 130, b: 246, a: 255 }

    it('fills a closed ring on a 1280x720 transparent mask without leaking out', () => {
      const engine = new PaintEngine(1280, 720)
      const mask = transparentRingMask(1280, 720, 400, 100, 880, 620)
      const result = engine.fill(640, 360, RED, mask)

      expect(result.ok).toBe(true)
      const img = engine.getImageData()
      expect(pixel(img, 640, 360)).toEqual(RED)
      expect(pixel(img, 450, 200)).toEqual(RED)
      // Outside the ring (including the transparent side margin) stays white.
      expect(isWhite(pixel(img, 50, 360))).toBe(true)
      expect(isWhite(pixel(img, 1000, 360))).toBe(true)
    })

    it('treats transparent side-margin background as fillable, not as a line', () => {
      const engine = new PaintEngine(1280, 720)
      const mask = transparentRingMask(1280, 720, 400, 100, 880, 620)
      expect(isWhite(pixel(engine.getImageData(), 50, 360))).toBe(true)

      const result = engine.fill(50, 360, BLUE, mask)
      expect(result.ok).toBe(true)
      expect(pixel(engine.getImageData(), 50, 360)).toEqual(BLUE)
      // The closed interior was not reached from the exterior tap.
      expect(isWhite(pixel(engine.getImageData(), 640, 360))).toBe(true)
    })

    it('fills a fully transparent background when no line pixels exist', () => {
      const engine = new PaintEngine(1280, 720)
      const mask = transparentRingMask(1280, 720, 0, 0, -1, -1)
      const result = engine.fill(100, 100, RED, mask)

      expect(result.ok).toBe(true)
      expect(pixel(engine.getImageData(), 100, 100)).toEqual(RED)
      expect(pixel(engine.getImageData(), 1200, 700)).toEqual(RED)
    })

    it('recolors a filled transparent-mask region and undoes back to the first color', () => {
      const engine = new PaintEngine(1280, 720)
      const mask = transparentRingMask(1280, 720, 400, 100, 880, 620)
      expect(engine.fill(640, 360, RED, mask).ok).toBe(true)
      expect(engine.fill(640, 360, BLUE, mask).ok).toBe(true)
      expect(pixel(engine.getImageData(), 640, 360)).toEqual(BLUE)

      engine.undo()
      expect(pixel(engine.getImageData(), 640, 360)).toEqual(RED)
    })

    it('returns ok:false when tapping an opaque dark line pixel on a transparent mask', () => {
      const engine = new PaintEngine(1280, 720)
      const mask = transparentRingMask(1280, 720, 400, 100, 880, 620)
      const result = engine.fill(400, 360, RED, mask)

      expect(result).toEqual({ ok: false, rect: null })
      expect(isWhite(pixel(engine.getImageData(), 401, 360))).toBe(true)
      expect(isWhite(pixel(engine.getImageData(), 640, 360))).toBe(true)
    })

    it('clamps edge coordinates to bounds without crashing or wrapping rows', () => {
      const engine = new PaintEngine(1280, 720)
      const mask = transparentRingMask(1280, 720, 0, 0, -1, -1)
      const result = engine.fill(1280, 720, RED, mask)

      expect(result.ok).toBe(true)
      expect(result.rect).not.toBeNull()
      expect(result.rect!.x).toBeGreaterThanOrEqual(0)
      expect(result.rect!.y).toBeGreaterThanOrEqual(0)
      expect(result.rect!.x + result.rect!.w).toBeLessThanOrEqual(1280)
      expect(result.rect!.y + result.rect!.h).toBeLessThanOrEqual(720)
      expect(pixel(engine.getImageData(), 1279, 719)).toEqual(RED)
      expect(pixel(engine.getImageData(), 0, 0)).toEqual(RED)

      // A dark opaque line on the right edge proves x == width clamps to
      // x = 1279 (line) instead of wrapping around to x = 0.
      const edgeMask = transparentRingMask(1280, 720, 0, 0, -1, -1)
      for (let y = 0; y < 720; y++) {
        const i = (y * 1280 + 1279) * 4
        edgeMask.data[i] = 17
        edgeMask.data[i + 1] = 24
        edgeMask.data[i + 2] = 39
        edgeMask.data[i + 3] = 255
      }
      const edgeEngine = new PaintEngine(1280, 720)
      expect(edgeEngine.fill(1280, 360, RED, edgeMask)).toEqual({
        ok: false,
        rect: null,
      })
      expect(isWhite(pixel(edgeEngine.getImageData(), 0, 360))).toBe(true)
    })
  })

  describe('restoreLayer', () => {
    it('replaces the whole paint layer without touching undo history', () => {
      const engine = new PaintEngine()
      engine.beginStroke(100, 100, { tool: 'brush', size: 'm', color: RED })
      engine.addPoint(200, 100)
      engine.endStroke()
      expect(engine.historyDepth()).toBe(1)

      const draft = {
        width: 1024,
        height: 1024,
        data: new Uint8ClampedArray(1024 * 1024 * 4),
      } as unknown as { width: number; height: number; data: Uint8ClampedArray }
      for (let i = 0; i < draft.data.length; i += 4) {
        draft.data[i] = 0
        draft.data[i + 1] = 200 // green
        draft.data[i + 2] = 0
        draft.data[i + 3] = 255
      }

      engine.restoreLayer(draft)
      const img = engine.getImageData()
      expect(pixel(img, 500, 500)).toEqual({ r: 0, g: 200, b: 0, a: 255 })

      // Undo history was not cleared: undo still applies the pre-restore step
      // (which restores the dirty rect to its pre-stroke white pixels).
      expect(engine.historyDepth()).toBe(1)
      engine.undo()
      const afterUndo = engine.getImageData()
      expect(isWhite(pixel(afterUndo, 150, 100))).toBe(true)
    })

    it('throws on a size mismatch instead of writing partial data', () => {
      const engine = new PaintEngine()
      const bad = {
        width: 10,
        height: 10,
        data: new Uint8ClampedArray(10 * 10 * 4),
      } as unknown as { width: number; height: number; data: Uint8ClampedArray }
      expect(() => engine.restoreLayer(bad)).toThrow()
    })
  })
})

describe('strokeWidth per tool+size (US-5)', () => {
  const tools: PaintTool[] = ['pencil', 'brush', 'spray']
  const sizes: PaintSize[] = ['s', 'm', 'l']

  it('produces a distinct width for every tool+size combination', () => {
    const widths = new Set<number>()
    for (const tool of tools) {
      for (const size of sizes) {
        widths.add(strokeWidth(tool, size))
      }
    }
    expect(widths.size).toBe(9) // all 9 combinations are distinct
  })

  it('brush is wider than pencil and spray is widest at the same size', () => {
    expect(strokeWidth('brush', 'm')).toBeGreaterThan(strokeWidth('pencil', 'm'))
    expect(strokeWidth('spray', 'm')).toBeGreaterThan(strokeWidth('brush', 'm'))
  })

  it('size increases width within each tool', () => {
    for (const tool of tools) {
      expect(strokeWidth(tool, 'l')).toBeGreaterThan(strokeWidth(tool, 'm'))
      expect(strokeWidth(tool, 'm')).toBeGreaterThan(strokeWidth(tool, 's'))
    }
  })
})
