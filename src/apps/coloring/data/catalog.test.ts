import { describe, it, expect } from 'vitest'
import {
  CATEGORIES,
  getCategory,
  getDrawing,
  getDrawingsForCategory,
  isDrawingReady,
} from './catalog'

describe('coloring catalog', () => {
  it('has exactly 11 categories', () => {
    expect(CATEGORIES).toHaveLength(11)
  })

  it('each category has consistent ids and paths (80 SVG line-art + 1 blank canvas)', () => {
    const seenIds = new Set<string>()
    const expectedCategoryIds = [
      'animals',
      'vehicles',
      'fruits',
      'nature',
      'dinosaurs',
      'ocean',
      'space',
      'farm',
      'sweets',
      'toys',
      'free-draw',
    ]
    expect(CATEGORIES.map((c) => c.id).sort()).toEqual(
      expectedCategoryIds.sort(),
    )

    for (const category of CATEGORIES) {
      const isFreeDraw = category.id === 'free-draw'
      expect(category.drawings).toHaveLength(isFreeDraw ? 1 : 8)
      for (const drawing of category.drawings) {
        expect(drawing.categoryId).toBe(category.id)
        expect(drawing.id.startsWith(`${category.id}-`)).toBe(true)
        expect(typeof drawing.titleKey).toBe('string')
        expect(drawing.titleKey.length).toBeGreaterThan(0)
        if (isFreeDraw) {
          expect(drawing.id).toBe('free-draw-blank')
          expect(drawing.blank).toBe(true)
          expect(drawing.svgPath).toBe('')
        } else {
          const slug = drawing.id.slice(category.id.length + 1)
          expect(drawing.svgPath).toBe(`drawings/${category.id}/${slug}.svg`)
          expect(drawing.blank).not.toBe(true)
        }
        expect(seenIds.has(drawing.id)).toBe(false)
        seenIds.add(drawing.id)
      }
    }

    expect(seenIds.size).toBe(81)
  })

  it('animals-cat and vehicles-car are ready (reference SVGs)', () => {
    expect(isDrawingReady('animals-cat')).toBe(true)
    expect(isDrawingReady('vehicles-car')).toBe(true)
  })

  it('all 81 drawings are ready (80 SVG line-art + 1 blank canvas)', () => {
    for (const category of CATEGORIES) {
      for (const drawing of category.drawings) {
        expect(isDrawingReady(drawing.id)).toBe(true)
      }
    }
  })

  it('lookups resolve categories and drawings', () => {
    expect(getCategory('animals')?.titleKey).toBe(
      'coloring.categories.animals.title',
    )
    expect(getCategory('vehicles')?.icon).toBe('🚗')
    expect(getCategory('free-draw')?.titleKey).toBe(
      'coloring.categories.freeDraw.title',
    )
    expect(getCategory('free-draw')?.icon).toBe('✏️')
    expect(getCategory('nope')).toBeUndefined()

    const cat = getDrawing('animals', 'animals-cat')
    expect(cat?.titleKey).toBe('coloring.drawings.animals.cat')
    expect(cat?.svgPath).toBe('drawings/animals/cat.svg')

    const blank = getDrawing('free-draw', 'free-draw-blank')
    expect(blank?.titleKey).toBe('coloring.drawings.freeDraw.blank')
    expect(blank?.svgPath).toBe('')
    expect(blank?.blank).toBe(true)

    // drawing id must belong to the requested category
    expect(getDrawing('vehicles', 'animals-cat')).toBeUndefined()

    expect(getDrawingsForCategory('vehicles')).toHaveLength(8)
    expect(getDrawingsForCategory('free-draw')).toHaveLength(1)
    expect(getDrawingsForCategory('nope')).toEqual([])
  })
})
