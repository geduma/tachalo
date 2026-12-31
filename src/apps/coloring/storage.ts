// Kids Library — Coloring storage layer (draft + PNG export).
//
// All keys are prefixed `geduma_kids_`.
//   - `geduma_kids_draft_v1`: one record per drawing, { dataUrl, updatedAt }.
//     Draft autosaves after each stroke/fill and restores the paint layer when
//     the drawing is reopened. Undo history is NOT stored.
//
// On quota or corrupted data: never crash, keep the on-screen artwork, and let
// the UI show a localized message with an icon (StorageError, caught by the
// components).

export const DRAFT_STORAGE_KEY = 'geduma_kids_draft_v1'

export interface DraftEntry {
  dataUrl: string // PNG dataUrl of the 1024x1024 paint layer
  updatedAt: number
}

export class StorageError extends Error {
  readonly kind: 'quota' | 'corrupt'

  constructor(kind: 'quota' | 'corrupt', message: string) {
    super(message)
    this.name = 'StorageError'
    this.kind = kind
  }
}

export function isStorageError(err: unknown): err is StorageError {
  return err instanceof StorageError
}

function isQuotaError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'QuotaExceededError') return true
  const error = err as Error | undefined
  const code = (error as { code?: number })?.code
  if (code === 22) return true
  const message = error?.message ?? String(err ?? '')
  return /quota/i.test(message)
}

/** Read and parse a JSON value from localStorage. Throws StorageError('corrupt') on bad data. */
function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    throw new StorageError('corrupt', `Stored data for ${key} is corrupted and was ignored`)
  }
}

/** Write a JSON value to localStorage. Throws StorageError('quota') when full. */
function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageError('quota', 'Local storage is full; the artwork could not be saved')
    }
    throw new StorageError('corrupt', `Could not write storage for ${key}`)
  }
}

// ---------------------------------------------------------------------------
// Draft store: one record per drawing under `geduma_kids_draft_v1`
// ---------------------------------------------------------------------------

export function readDraftStore(): Record<string, DraftEntry> {
  const store = readJson(DRAFT_STORAGE_KEY, {})
  if (store === null || typeof store !== 'object' || Array.isArray(store)) {
    throw new StorageError('corrupt', `Stored data for ${DRAFT_STORAGE_KEY} is corrupted and was ignored`)
  }
  return store as Record<string, DraftEntry>
}

export function loadDraft(drawingId: string): string | null {
  return readDraftStore()[drawingId]?.dataUrl ?? null
}

export function draftExists(drawingId: string): boolean {
  return drawingId in readDraftStore()
}

export function saveDraft(drawingId: string, dataUrl: string): void {
  const store = readDraftStore()
  store[drawingId] = { dataUrl, updatedAt: Date.now() }
  writeJson(DRAFT_STORAGE_KEY, store)
}

export function clearDraft(drawingId: string): void {
  const store = readDraftStore()
  if (!(drawingId in store)) return
  delete store[drawingId]
  writeJson(DRAFT_STORAGE_KEY, store)
}

// ---------------------------------------------------------------------------
// Flatten: paint layer + line-art mask onto a white background.
// Used for the 1024x1024 PNG download.
// ---------------------------------------------------------------------------

export function flattenArtwork(
  paint: { width: number; height: number; data: Uint8ClampedArray },
  mask: ImageData | null,
  outW: number,
  outH: number,
  type: 'image/png' | 'image/jpeg',
  quality?: number,
): string {
  const off = document.createElement('canvas')
  off.width = outW
  off.height = outH
  const ctx = off.getContext('2d')
  if (!ctx) {
    throw new Error('flattenArtwork: canvas 2d context is not available')
  }

  // White background (PNG export must never ship a transparent canvas).
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, outW, outH)

  // Paint layer, scaled to fit the output size.
  const tmp = document.createElement('canvas')
  tmp.width = paint.width
  tmp.height = paint.height
  const tctx = tmp.getContext('2d')
  if (!tctx) {
    throw new Error('flattenArtwork: canvas 2d context is not available')
  }
  tctx.putImageData(new ImageData(paint.data.slice(), paint.width, paint.height), 0, 0)
  ctx.drawImage(tmp, 0, 0, outW, outH)

  // Line art on top: transparent mask pixels show the paint through,
  // opaque black line pixels tuck over the colors.
  if (mask) {
    const m = document.createElement('canvas')
    m.width = mask.width
    m.height = mask.height
    const mctx = m.getContext('2d')
    if (!mctx) {
      throw new Error('flattenArtwork: canvas 2d context is not available')
    }
    mctx.putImageData(mask, 0, 0)
    ctx.drawImage(m, 0, 0, outW, outH)
  }

  return quality !== undefined ? off.toDataURL(type, quality) : off.toDataURL(type)
}
