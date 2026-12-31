import { describe, it, expect } from 'vitest'
import { clientToCanvasPoint } from './coordinates'

const squareRect = { left: 0, top: 0, width: 512, height: 512 }

describe('clientToCanvasPoint', () => {
  it('maps all 4 corners and center in unrotated mode', () => {
    expect(clientToCanvasPoint(0, 0, squareRect, false)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(512, 0, squareRect, false)).toEqual({ x: 1024, y: 0 })
    expect(clientToCanvasPoint(512, 512, squareRect, false)).toEqual({ x: 1024, y: 1024 })
    expect(clientToCanvasPoint(0, 512, squareRect, false)).toEqual({ x: 0, y: 1024 })
    expect(clientToCanvasPoint(256, 256, squareRect, false)).toEqual({ x: 512, y: 512 })
  })

  it('maps all 4 screen corners and center under clockwise 90deg rotation', () => {
    expect(clientToCanvasPoint(0, 0, squareRect, true)).toEqual({ x: 0, y: 1024 })
    expect(clientToCanvasPoint(512, 0, squareRect, true)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(512, 512, squareRect, true)).toEqual({ x: 1024, y: 0 })
    expect(clientToCanvasPoint(0, 512, squareRect, true)).toEqual({ x: 1024, y: 1024 })
    expect(clientToCanvasPoint(256, 256, squareRect, true)).toEqual({ x: 512, y: 512 })
  })

  it('clamps out-of-range pointer positions to [0, internalSize]', () => {
    const max = 1024
    for (const rotated of [false, true]) {
      const insideLeft = clientToCanvasPoint(-500, 256, squareRect, rotated, max)
      const outsideRight = clientToCanvasPoint(2000, -300, squareRect, rotated, max)
      for (const p of [insideLeft, outsideRight]) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(max)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(max)
      }
    }

    expect(clientToCanvasPoint(-100, -100, squareRect, false)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(900, 900, squareRect, false)).toEqual({ x: 1024, y: 1024 })
    expect(clientToCanvasPoint(900, -100, squareRect, true)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(-100, 900, squareRect, true)).toEqual({ x: 1024, y: 1024 })
  })

  it('supports non-square, offset rects and custom internal sizes', () => {
    const offsetRect = { left: 100, top: 40, width: 200, height: 400 }
    expect(clientToCanvasPoint(100, 40, offsetRect, false, 1000)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(300, 440, offsetRect, false, 1000)).toEqual({ x: 1000, y: 1000 })
    expect(clientToCanvasPoint(200, 240, offsetRect, false, 1000)).toEqual({ x: 500, y: 500 })
    expect(clientToCanvasPoint(250, 120, offsetRect, false, 1000)).toEqual({ x: 750, y: 200 })

    const rotatedRect = { left: 100, top: 50, width: 300, height: 200 }
    expect(clientToCanvasPoint(250, 150, rotatedRect, true)).toEqual({ x: 512, y: 512 })
    expect(clientToCanvasPoint(100, 150, rotatedRect, true)).toEqual({ x: 512, y: 1024 })
    expect(clientToCanvasPoint(175, 100, rotatedRect, true)).toEqual({ x: 256, y: 768 })
  })

  it('returns rounded integers and handles zero-size rects without NaN', () => {
    const third = clientToCanvasPoint(1024 / 3, 1024 / 3, { left: 0, top: 0, width: 1024, height: 1024 }, false)
    expect(third).toEqual({ x: 341, y: 341 })

    const degenerate = clientToCanvasPoint(10, 10, { left: 0, top: 0, width: 0, height: 0 }, true)
    expect(Number.isFinite(degenerate.x)).toBe(true)
    expect(Number.isFinite(degenerate.y)).toBe(true)
    expect(degenerate).toEqual({ x: 0, y: 0 })
  })

  it('maps 16:9 unrotated rect corners and center onto 1280x720', () => {
    const wideRect = { left: 0, top: 0, width: 640, height: 360 }
    expect(clientToCanvasPoint(0, 0, wideRect, false, 1280, 720)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(640, 0, wideRect, false, 1280, 720)).toEqual({ x: 1280, y: 0 })
    expect(clientToCanvasPoint(640, 360, wideRect, false, 1280, 720)).toEqual({ x: 1280, y: 720 })
    expect(clientToCanvasPoint(0, 360, wideRect, false, 1280, 720)).toEqual({ x: 0, y: 720 })
    expect(clientToCanvasPoint(320, 180, wideRect, false, 1280, 720)).toEqual({ x: 640, y: 360 })
  })

  it('maps 16:9 rotated bounding box corners and center onto 1280x720', () => {
    const rotatedRect = { left: 0, top: 0, width: 360, height: 640 }
    expect(clientToCanvasPoint(0, 0, rotatedRect, true, 1280, 720)).toEqual({ x: 0, y: 720 })
    expect(clientToCanvasPoint(360, 0, rotatedRect, true, 1280, 720)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(360, 640, rotatedRect, true, 1280, 720)).toEqual({ x: 1280, y: 0 })
    expect(clientToCanvasPoint(0, 640, rotatedRect, true, 1280, 720)).toEqual({ x: 1280, y: 720 })
    expect(clientToCanvasPoint(180, 320, rotatedRect, true, 1280, 720)).toEqual({ x: 640, y: 360 })
  })

  it('clamps 16:9 out-of-range pointers to 1280x720 without crossing axes', () => {
    const wideRect = { left: 0, top: 0, width: 640, height: 360 }
    expect(clientToCanvasPoint(-100, -100, wideRect, false, 1280, 720)).toEqual({ x: 0, y: 0 })
    expect(clientToCanvasPoint(900, 500, wideRect, false, 1280, 720)).toEqual({ x: 1280, y: 720 })
    const rotatedRect = { left: 0, top: 0, width: 360, height: 640 }
    expect(clientToCanvasPoint(-100, -100, rotatedRect, true, 1280, 720)).toEqual({ x: 0, y: 720 })
    expect(clientToCanvasPoint(500, 900, rotatedRect, true, 1280, 720)).toEqual({ x: 1280, y: 0 })
  })
})
