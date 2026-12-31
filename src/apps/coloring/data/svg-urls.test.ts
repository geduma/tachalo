import { describe, it, expect } from 'vitest'
import { READY_DRAWING_IDS } from './catalog'
import {
  SVG_BY_ID,
  getCategoryPreviewUrl,
  getDrawingSvgUrl,
} from './svg-urls'

describe('shared SVG URL map', () => {
  it('covers every SVG-backed drawing exactly once', () => {
    const svgBackedIds = new Set(
      [...READY_DRAWING_IDS].filter((id) => id !== 'free-draw-blank'),
    )
    expect(Object.keys(SVG_BY_ID)).toHaveLength(80)
    expect(new Set(Object.keys(SVG_BY_ID))).toEqual(svgBackedIds)
    for (const url of Object.values(SVG_BY_ID)) {
      expect(typeof url).toBe('string')
      expect(url.length).toBeGreaterThan(0)
    }
  })

  it('returns the drawing preview by id', () => {
    expect(getDrawingSvgUrl('animals-cat')).toBe(SVG_BY_ID['animals-cat'])
    expect(getDrawingSvgUrl('unknown-id')).toBeUndefined()
    expect(getDrawingSvgUrl('free-draw-blank')).toBeUndefined()
  })

  it('returns the first drawing of a category as its representative preview', () => {
    expect(getCategoryPreviewUrl('animals')).toBe(SVG_BY_ID['animals-cat'])
    expect(getCategoryPreviewUrl('vehicles')).toBe(SVG_BY_ID['vehicles-car'])
    expect(getCategoryPreviewUrl('free-draw')).toBeUndefined()
    expect(getCategoryPreviewUrl('unknown-category')).toBeUndefined()
  })
})
