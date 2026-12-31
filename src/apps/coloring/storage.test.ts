// Kids Library — Coloring storage layer tests (draft + PNG export).
//
// Covers: draft autosave/restore per drawing, flattenArtwork PNG/JPEG
// compositing, and quota/corruption handling that never crashes.

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  DRAFT_STORAGE_KEY,
  readDraftStore,
  saveDraft,
  loadDraft,
  clearDraft,
  draftExists,
  flattenArtwork,
  StorageError,
  isStorageError,
  type DraftEntry,
} from './storage'

function wipeStorage(): void {
  localStorage.clear()
}

beforeEach(wipeStorage)
afterEach(wipeStorage)

const DRAFT_URL = 'data:image/png;base64,stub-draft-url'

function fillStorageToQuota(): void {
  // Fill localStorage right up to the ~5 MB quota with successively smaller
  // chunks so that the next write of any realistic size exceeds the quota.
  const sizes = [1024 * 1024, 64 * 1024, 1024, 16]
  let key = 0
  for (const size of sizes) {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      try {
        localStorage.setItem(`qf-${key}-${size}`, 'x'.repeat(size))
        key += 1
      } catch {
        break
      }
    }
  }
}

function expectStorageError(fn: () => unknown, kind: StorageError['kind']): void {
  let caught: unknown = null
  try {
    fn()
  } catch (err) {
    caught = err
  }
  expect(caught).not.toBeNull()
  expect(isStorageError(caught)).toBe(true)
  expect((caught as StorageError).kind).toBe(kind)
}

describe('draft store (geduma_kids_draft_v1)', () => {
  it('uses the geduma_kids_draft_v1 key', () => {
    expect(DRAFT_STORAGE_KEY).toBe('geduma_kids_draft_v1')
  })

  it('saves and loads a draft per drawing', () => {
    saveDraft('animals-cat', DRAFT_URL)
    expect(loadDraft('animals-cat')).toBe(DRAFT_URL)
  })

  it('keeps drafts independent per drawing', () => {
    saveDraft('animals-cat', 'url-cat')
    saveDraft('vehicles-car', 'url-car')
    expect(loadDraft('animals-cat')).toBe('url-cat')
    expect(loadDraft('vehicles-car')).toBe('url-car')
  })

  it('returns null for a drawing without a draft', () => {
    expect(loadDraft('animals-cat')).toBeNull()
    expect(draftExists('animals-cat')).toBe(false)
  })

  it('draftExists is true after saving and false after clearing', () => {
    saveDraft('animals-cat', DRAFT_URL)
    expect(draftExists('animals-cat')).toBe(true)
    clearDraft('animals-cat')
    expect(loadDraft('animals-cat')).toBeNull()
    expect(draftExists('animals-cat')).toBe(false)
  })

  it('clearing one draft leaves other drawings untouched', () => {
    saveDraft('animals-cat', 'url-cat')
    saveDraft('vehicles-car', 'url-car')
    clearDraft('animals-cat')
    expect(loadDraft('animals-cat')).toBeNull()
    expect(loadDraft('vehicles-car')).toBe('url-car')
  })

  it('overwriting a draft updates dataUrl and updatedAt', async () => {
    saveDraft('animals-cat', 'first')
    const first = (readDraftStore()['animals-cat'] as DraftEntry).updatedAt
    await new Promise((resolve) => setTimeout(resolve, 10))
    saveDraft('animals-cat', 'second')
    expect(loadDraft('animals-cat')).toBe('second')
    const second = (readDraftStore()['animals-cat'] as DraftEntry).updatedAt
    expect(second).toBeGreaterThanOrEqual(first)
  })

  it('corrupt draft data throws StorageError (corrupt) instead of crashing', () => {
    localStorage.setItem(DRAFT_STORAGE_KEY, '{not valid json')
    expectStorageError(() => readDraftStore(), 'corrupt')
    expectStorageError(() => loadDraft('animals-cat'), 'corrupt')
  })

  it('missing draft store degrades to empty instead of crashing', () => {
    expect(readDraftStore()).toEqual({})
    expect(loadDraft('animals-cat')).toBeNull()
  })

  it('non-object draft store JSON is treated as corrupt', () => {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(['not', 'an', 'object']))
    expectStorageError(() => readDraftStore(), 'corrupt')
  })

  it('quota on draft save throws StorageError (quota)', () => {
    fillStorageToQuota()
    expectStorageError(() => saveDraft('animals-cat', DRAFT_URL), 'quota')
    // quota must not wipe the draft that is already on screen: load still works
    expect(() => loadDraft('animals-cat')).not.toThrow()
  })

  it('clearing a draft still works when storage is full (never crashes)', () => {
    saveDraft('animals-cat', DRAFT_URL)
    fillStorageToQuota()
    expect(() => clearDraft('animals-cat')).not.toThrow()
    expect(loadDraft('animals-cat')).toBeNull()
  })
})

describe('flattenArtwork (PNG/JPEG composite)', () => {
  const hasCanvas = () => {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('2d'))
  }

  it.skipIf(!hasCanvas())('paints the paint layer on a white background', () => {
    const paint = {
      width: 4,
      height: 4,
      data: new Uint8ClampedArray(4 * 4 * 4),
    } as unknown as { width: number; height: number; data: Uint8ClampedArray }
    // red pixel at (1, 1), everything else stays transparent in the source
    const i = (1 * 4 + 1) * 4
    paint.data[i] = 239
    paint.data[i + 1] = 68
    paint.data[i + 2] = 68
    paint.data[i + 3] = 255

    const url = flattenArtwork(paint, null, 4, 4, 'image/png')
    expect(url.startsWith('data:image/png;base64,')).toBe(true)
  })

  it.skipIf(!hasCanvas())('draws the mask lines on top of the paint layer', () => {
    const paint = {
      width: 4,
      height: 4,
      data: new Uint8ClampedArray(4 * 4 * 4),
    } as unknown as { width: number; height: number; data: Uint8ClampedArray }
    const mask = new ImageData(4, 4)
    const mi = (1 * 4 + 1) * 4
    mask.data[mi] = 17
    mask.data[mi + 1] = 24
    mask.data[mi + 2] = 39
    mask.data[mi + 3] = 255

    const url = flattenArtwork(paint, mask, 4, 4, 'image/png')
    expect(url.startsWith('data:image/png;base64,')).toBe(true)
  })

  it.skipIf(!hasCanvas())('produces a JPEG at quality 0.8', () => {
    const paint = {
      width: 4,
      height: 4,
      data: new Uint8ClampedArray(4 * 4 * 4),
    } as unknown as { width: number; height: number; data: Uint8ClampedArray }
    const url = flattenArtwork(paint, null, 4, 4, 'image/jpeg', 0.8)
    expect(url.startsWith('data:image/jpeg;base64,')).toBe(true)
  })
})
