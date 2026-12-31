import { describe, it, expect } from 'vitest'
import { es } from './es'
import { en } from './en'
import { t } from './index'

function collectKeys(node: unknown, prefix = ''): string[] {
  const keys: string[] = []
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const full = `${prefix}${key}`
      if (typeof value === 'string') {
        keys.push(full)
      } else if (value && typeof value === 'object') {
        keys.push(...collectKeys(value, `${full}.`))
      }
    }
  }
  return keys
}

describe('i18n shape', () => {
  it('en covers every es key (build fails on missing key)', () => {
    const esKeys = collectKeys(es)
    const missing = esKeys.filter((key) => {
      const parts = key.split('.')
      let node: unknown = en
      for (const part of parts) {
        if (node === null || node === undefined || typeof node !== 'object') {
          return true
        }
        node = (node as Record<string, unknown>)[part]
      }
      return typeof node !== 'string'
    })
    expect(missing).toEqual([])
  })

  it('resolves free-draw category and blank canvas labels in both languages', () => {
    expect(t('coloring.categories.freeDraw.title', 'es')).toBe('Dibujo libre')
    expect(t('coloring.categories.freeDraw.title', 'en')).toBe('Free draw')
    expect(t('coloring.drawings.freeDraw.blank', 'es')).toBe('Lienzo en blanco')
    expect(t('coloring.drawings.freeDraw.blank', 'en')).toBe('Blank canvas')
  })
})
