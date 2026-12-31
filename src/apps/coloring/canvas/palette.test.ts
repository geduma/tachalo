import { describe, it, expect } from 'vitest'
import { PALETTE, DEFAULT_COLOR } from './palette'
import type { PaintColor } from './engine'

const hasColor = (predicate: (c: PaintColor) => boolean) =>
  PALETTE.some(predicate)

describe('paint palette (H7 US-2)', () => {
  it('exports exactly 16 distinct PaintColor entries', () => {
    expect(PALETTE).toHaveLength(16)
    const keys = new Set(PALETTE.map((c) => `${c.r},${c.g},${c.b},${c.a}`))
    expect(keys.size).toBe(16)
  })

  it('keeps red as the default first color', () => {
    expect(DEFAULT_COLOR).toBe(PALETTE[0])
    expect(DEFAULT_COLOR.r).toBeGreaterThan(200)
    expect(DEFAULT_COLOR.g).toBeLessThan(100)
    expect(DEFAULT_COLOR.b).toBeLessThan(100)
  })

  it('uses opaque, valid 8-bit RGBA channels', () => {
    for (const c of PALETTE) {
      for (const channel of [c.r, c.g, c.b, c.a]) {
        expect(Number.isInteger(channel)).toBe(true)
        expect(channel).toBeGreaterThanOrEqual(0)
        expect(channel).toBeLessThanOrEqual(255)
      }
      expect(c.a).toBe(255)
    }
  })

  it('covers every key hue family requested for children', () => {
    const families: Record<string, (c: PaintColor) => boolean> = {
      red: (c) => c.r > 220 && c.g < 90 && c.b < 90,
      orange: (c) => c.r > 230 && c.g >= 100 && c.g <= 135 && c.b < 40,
      amber: (c) => c.r > 230 && c.g >= 145 && c.g < 180 && c.b < 40,
      yellow: (c) => c.r > 230 && c.g > 190 && c.b < 50,
      lime: (c) => c.r >= 110 && c.r <= 155 && c.g > 190 && c.b < 50,
      green: (c) => c.r < 60 && c.g > 180 && c.b > 70 && c.b < 120,
      teal: (c) => c.r < 50 && c.g > 160 && c.b > 140,
      skyBlue: (c) => c.r < 80 && c.g > 170 && c.b > 230,
      royalBlue: (c) => c.b > 230 && c.g >= 110 && c.g <= 150 && c.r < 80,
      indigo: (c) => c.b > 200 && c.r < 100 && c.g < 90,
      violetPurple: (c) => c.b > 230 && c.r > 120 && c.r < 160 && c.g < 110,
      pink: (c) => c.r > 220 && c.g < 100 && c.b > 130 && c.b < 180,
      brown: (c) => c.r > 120 && c.r < 180 && c.g > 40 && c.g < 90 && c.b < 30,
      peachSkin: (c) => c.r > 240 && c.g > 180 && c.g < 225 && c.b > 130 && c.b < 175,
      gray: (c) => Math.abs(c.r - c.g) < 15 && Math.abs(c.g - c.b) < 25 && c.r > 120 && c.r < 190,
      black: (c) => c.r === 0 && c.g === 0 && c.b === 0,
    }

    for (const [name, predicate] of Object.entries(families)) {
      expect(
        hasColor(predicate),
        `missing paint hue family: ${name}`,
      ).toBe(true)
    }
  })
})
