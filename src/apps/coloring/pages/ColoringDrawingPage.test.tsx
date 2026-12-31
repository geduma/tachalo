/// <reference types="node" />
// Geduma Kids Library — Coloring drawing page tests (H4 + H6).
//
// Covers: draft load on mount, autosave after strokes/fills, real-time blit
// during a drag, Clear All clearing the draft, PNG export via flattenArtwork,
// storage error banner (quota / corrupt, localized, never crashes), and the
// absence of a saved-artworks collection (draft autosave + PNG download only).

import { readFileSync } from 'node:fs'
import { fileURLToPath, URL as NodeURL } from 'node:url'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import ColoringDrawingPage from './ColoringDrawingPage'
import { PaintEngine } from '../canvas/engine'
import { DEFAULT_COLOR, PALETTE } from '../canvas/palette'
import { t } from '../../../i18n'
import {
  saveDraft,
  loadDraft,
  clearDraft,
  flattenArtwork,
  StorageError,
} from '../storage'

const mockSaveDraft = saveDraft as unknown as ReturnType<typeof vi.fn>
const mockLoadDraft = loadDraft as unknown as ReturnType<typeof vi.fn>
const mockClearDraft = clearDraft as unknown as ReturnType<typeof vi.fn>
const mockFlattenArtwork = flattenArtwork as unknown as ReturnType<typeof vi.fn>

vi.mock('../storage', () => ({
  DRAFT_STORAGE_KEY: 'geduma_kids_draft_v1',
  saveDraft: vi.fn(),
  loadDraft: vi.fn(() => null),
  clearDraft: vi.fn(),
  draftExists: vi.fn(() => false),
  flattenArtwork: vi.fn(() => 'data:image/png;base64,stub-png'),
  StorageError: class StorageError extends Error {
    readonly kind: 'quota' | 'corrupt'
    constructor(kind: 'quota' | 'corrupt', message: string) {
      super(message)
      this.name = 'StorageError'
      this.kind = kind
    }
  },
  isStorageError: vi.fn((err: unknown) => err instanceof StorageError),
}))

vi.mock('../drawings/animals/cat.svg', () => ({ default: 'cat.svg' }))
vi.mock('../drawings/vehicles/car.svg', () => ({ default: 'car.svg' }))

function renderPage(initialEntry = '/coloring/animals/animals-cat') {
  let location: { pathname: string } | null = null
  function Probe() {
    location = useLocation()
    return null
  }
  const utils = render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/coloring/:categoryId/:drawingId"
          element={<ColoringDrawingPage />}
        />
        <Route path="/coloring/:categoryId" element={<div>category</div>} />
      </Routes>
      <Probe />
    </MemoryRouter>,
  )
  return { ...utils, getLocation: () => location?.pathname ?? null }
}

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {})
  vi.spyOn(
    Element.prototype,
    'releasePointerCapture',
  ).mockImplementation(() => {})
  mockSaveDraft.mockClear()
  mockLoadDraft.mockClear()
  mockClearDraft.mockClear()
  mockFlattenArtwork.mockClear()
  mockLoadDraft.mockReturnValue(null)
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

function canvasRectSpy(
  rect = { left: 0, top: 0, width: 640, height: 360 },
): HTMLCanvasElement {
  const canvas = document.querySelector('canvas.paint-canvas') as HTMLCanvasElement
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    ...rect,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    x: rect.left,
    y: rect.top,
    toJSON: () => ({}),
  } as unknown as DOMRect)
  return canvas
}

describe('drawing stylesheet guard (H7 US-1)', () => {
  it('imports ColoringDrawingPage.css so canvas and island styles are applied', () => {
    // Resolve relative to this test file without Vite's asset URL rewrite,
    // and pass a filesystem path string (jsdom's URL differs from Node's URL).
    const moduleUrl: string = import.meta.url
    const componentPath = fileURLToPath(
      new NodeURL('./ColoringDrawingPage.tsx', moduleUrl),
    )
    const source = readFileSync(componentPath, 'utf8')
    expect(source).toMatch(
      /import\s+['"]\.\/ColoringDrawingPage\.css['"]/,
    )
  })
})

describe('larger canvas and floating header badge (H8 US-1)', () => {
  function drawingCss(): string {
    const moduleUrl: string = import.meta.url
    return readFileSync(
      fileURLToPath(new NodeURL('./ColoringDrawingPage.css', moduleUrl)),
      'utf8',
    )
  }

  it('floats the header badge out of flow with compact ellipsized titles', () => {
    const css = drawingCss()

    expect(css).toMatch(
      /\.coloring-drawing-header\s*\{[^}]*position:\s*absolute/s,
    )
    expect(css).toMatch(/\.coloring-drawing-header\s*\{[^}]*display:\s*block/s)
    expect(css).toMatch(
      /\.coloring-drawing-header\s*\{[^}]*max-width:\s*min\(200px,\s*30vw\)/s,
    )
    expect(css).toMatch(/\.coloring-drawing-header\s*\{[^}]*z-index:\s*5/s)
    expect(css).toMatch(
      /\.coloring-drawing-header\s*\{[^}]*color-mix\(in oklch,\s*var\(--paper-sheet\)\s*88%,\s*transparent\)/s,
    )
    expect(css).toMatch(/\.coloring-drawing-heading\s*\{[^}]*text-align:\s*left/s)
    expect(css).toMatch(/\.coloring-drawing-title\s*\{[^}]*font-size:\s*13px/s)
    expect(css).toMatch(
      /\.coloring-drawing-subtitle\s*\{[^}]*font-size:\s*11px/s,
    )
    expect(css).toMatch(
      /\.coloring-drawing-title\s*\{[^}]*text-overflow:\s*ellipsis/s,
    )
    expect(css).toMatch(
      /\.coloring-drawing-subtitle\s*\{[^}]*text-overflow:\s*ellipsis/s,
    )
    expect(css.match(/position:\s*fixed/g)).toHaveLength(1)
  })

  it('reserves exact island clearance and sizes the canvas without viewport-height fallbacks', () => {
    const css = drawingCss()

    expect(css).toMatch(/\.coloring-drawing-body\s*\{[^}]*padding:\s*0;/s)
    expect(css).toMatch(
      /\.coloring-stage\s*\{[^}]*padding:\s*0 0 calc\(58px \+ env\(safe-area-inset-bottom\)\);/s,
    )
    expect(css).toMatch(/\.coloring-stage\s*\{[^}]*container-type:\s*size/s)
    expect(css).toMatch(/\.canvas-wrap\s*\{[^}]*height:\s*100%/s)
    expect(css).toMatch(/\.canvas-wrap\s*\{[^}]*aspect-ratio:\s*16 \/ 9/s)
    expect(css).toMatch(/\.canvas-wrap\s*\{[^}]*touch-action:\s*none/s)
    expect(css).toMatch(
      /@supports\s*\(width:\s*1cqw\)\s*\{\s*\.canvas-wrap\s*\{[^}]*width:\s*min\(100cqw,\s*calc\(100cqh \* 16 \/ 9\)\);[^}]*height:\s*min\(100cqh,\s*calc\(100cqw \* 9 \/ 16\)\);/s,
    )
    expect(css).toMatch(
      /\.line-art\s*\{[^}]*position:\s*absolute;[^}]*top:\s*0;[^}]*left:\s*50%;[^}]*height:\s*100%;[^}]*width:\s*auto;[^}]*aspect-ratio:\s*1 \/ 1;[^}]*transform:\s*translateX\(-50%\);/s,
    )
    expect(css).not.toMatch(/\.line-art\s*\{[^}]*inset:\s*0/s)
    expect(css).not.toContain('45dvh')
    expect(css).not.toContain('68vh')

    expect(css).toMatch(
      /\.coloring-island\s*\{[^}]*bottom:\s*max\(4px,\s*env\(safe-area-inset-bottom\)\);/s,
    )
    expect(css).toMatch(
      /\.coloring-island-action\s*\{[^}]*width:\s*44px;\s*height:\s*44px;/s,
    )
  })

  it('renders the header title and subtitle stacked in the floating badge', () => {
    renderPage()

    const header = document.querySelector(
      'header.coloring-drawing-header',
    ) as HTMLElement
    expect(header).not.toBeNull()
    expect(header.querySelector('h1.coloring-drawing-title')).toHaveTextContent(
      'Gato',
    )
    expect(
      header.querySelector('p.coloring-drawing-subtitle'),
    ).toHaveTextContent('Animales')
  })
})

describe('ColoringDrawingPage (H4 persistence)', () => {
  it('renders the drawing page with canvas and island actions in Spanish', () => {
    renderPage()

    expect(screen.getByText('Gato')).toBeInTheDocument()
    expect(screen.getByText('Animales')).toBeInTheDocument()
    const canvas = document.querySelector('canvas.paint-canvas') as HTMLCanvasElement
    expect(canvas).not.toBeNull()
    expect(canvas).toHaveAttribute('width', '1280')
    expect(canvas).toHaveAttribute('height', '720')
    expect(screen.getByRole('button', { name: 'Atrás' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Borrador' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Pinceles y colores' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Descargar PNG' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Galería')).not.toBeInTheDocument()
  })

  it('loads the draft for the current drawing on mount', () => {
    renderPage()

    expect(mockLoadDraft).toHaveBeenCalledWith('animals-cat')
  })

  it('autosaves the draft after a stroke', () => {
    renderPage()
    const canvas = canvasRectSpy()

    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    })
    fireEvent.pointerMove(canvas, {
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    })
    fireEvent.pointerUp(canvas, {
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    })

    expect(mockSaveDraft.mock.calls[0][0]).toBe('animals-cat')
    expect(mockSaveDraft.mock.calls[0][1]).toBeNull()
  })

  it('clears the draft on Clear All', () => {
    renderPage()

    fireEvent.click(screen.getByText('Borrar todo'))
    fireEvent.click(screen.getByText('Sí, borrar todo'))

    expect(mockClearDraft).toHaveBeenCalledWith('animals-cat')
  })

  it('exports PNG via flattenArtwork (white background, colors and outlines)', () => {
    renderPage()

    fireEvent.click(screen.getByText('Descargar PNG'))

    expect(mockFlattenArtwork).toHaveBeenCalledWith(
      expect.anything(),
      null,
      1280,
      720,
      'image/png',
    )
  })

  it('shows a localized storage error banner with an icon and never crashes', () => {
    mockLoadDraft.mockImplementation(() => {
      throw new StorageError(
        'corrupt',
        'Stored data is corrupted and was ignored',
      )
    })

    renderPage()

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Datos de almacenamiento dañados. Se ignoraron y tu dibujo se mantiene en pantalla.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('⚠️')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Cerrar'))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the storage error banner in English when the language is English', () => {
    localStorage.setItem('geduma_kids_language', 'en')
    mockLoadDraft.mockImplementation(() => {
      throw new StorageError('quota', 'quota exceeded')
    })

    renderPage()

    expect(
      screen.getByText('Storage is full. Your drawing stays on screen.'),
    ).toBeInTheDocument()
  })

  it('navigates back to the category without extra artwork saving', async () => {
    const { getLocation } = renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }))

    await waitFor(() => expect(getLocation()).toBe('/coloring/animals'))
    expect(mockFlattenArtwork).not.toHaveBeenCalled()
  })
})

describe('real-time stroke (US-1)', () => {
  it('blits painted pixels on pointer move before pointer up', () => {
    const putImageData = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      putImageData,
    } as unknown as CanvasRenderingContext2D)

    renderPage()
    const canvas = canvasRectSpy()

    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    })
    putImageData.mockClear()
    fireEvent.pointerMove(canvas, {
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    })

    // The blit must cover the dragged segment, not just the initial stamp.
    const blittedWidths = putImageData.mock.calls.map(
      (call) => (call[0] as ImageData).width,
    )
    expect(blittedWidths.some((width) => width > 100)).toBe(true)
    expect(mockSaveDraft).not.toHaveBeenCalled()

    fireEvent.pointerUp(canvas, {
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    })
    expect(mockSaveDraft).toHaveBeenCalledTimes(1)
  })

  it('enables the Undo button after a completed stroke', () => {
    renderPage()
    const canvas = canvasRectSpy()
    const undoButton = screen.getByRole('button', { name: 'Deshacer' })
    expect(undoButton).toBeDisabled()

    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 200, clientY: 200 })
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 200, clientY: 200 })

    expect(undoButton).toBeEnabled()
    fireEvent.click(undoButton)
    expect(undoButton).toBeDisabled()
  })
})

describe('touch gesture hardening (US-7)', () => {
  it('blocks non-passive touchmove on the canvas container only', () => {
    const addSpy = vi.spyOn(HTMLDivElement.prototype, 'addEventListener')
    renderPage()

    const wrap = document.querySelector('.canvas-wrap') as HTMLElement
    expect(wrap).not.toBeNull()
    const nonPassiveTouchMoves = addSpy.mock.calls
      .map((call, index) => ({ call, index }))
      .filter(
        ({ call }) =>
          call[0] === 'touchmove' &&
          (call[2] as AddEventListenerOptions | undefined)?.passive === false,
      )
    expect(nonPassiveTouchMoves).toHaveLength(1)
    expect(addSpy.mock.instances[nonPassiveTouchMoves[0].index]).toBe(wrap)
  })
})

function mockPortraitMedia(initialMatches: boolean) {
  let matches = initialMatches
  const listeners = new Set<EventListener>()
  const mql: Partial<MediaQueryList> = {
    media: '(orientation: portrait)',
    onchange: null,
    addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change') listeners.add(listener as EventListener)
    },
    removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change') listeners.delete(listener as EventListener)
    },
    addListener: (listener: EventListener) => listeners.add(listener),
    removeListener: (listener: EventListener) => listeners.delete(listener),
    dispatchEvent: (event: Event) => {
      listeners.forEach((listener) => listener(event))
      return true
    },
  }
  Object.defineProperty(mql, 'matches', { get: () => matches })
  window.matchMedia = (query: string) =>
    (query.includes('orientation: portrait')
      ? mql
      : { ...mql, matches: false, media: query }) as unknown as MediaQueryList

  return {
    setMatches(next: boolean) {
      matches = next
      const event = {
        type: 'change',
        matches: next,
        media: '(orientation: portrait)',
      } as MediaQueryListEvent
      act(() => {
        listeners.forEach((listener) => listener(event))
      })
    },
  }
}

describe('forced visual landscape and coordinates (H7 US-5)', () => {
  it('sizes the rotated root and square stage in CSS', () => {
    const moduleUrl: string = import.meta.url
    const cssPath = fileURLToPath(
      new NodeURL('./ColoringDrawingPage.css', moduleUrl),
    )
    const css = readFileSync(cssPath, 'utf8')

    expect(css).toMatch(/\.color-drawing--rotated[^{]*\{[^}]*rotate\(90deg\)/s)
    expect(css).toMatch(/\.color-drawing--rotated[^{]*\{[^}]*width:\s*100dvh/s)
    expect(css).toMatch(/\.color-drawing--rotated[^{]*\{[^}]*height:\s*100vw/s)
    expect(css).toMatch(/\.color-drawing--rotated[^{]*\{[^}]*transform-origin:\s*0\s+0/s)
    expect(css).toContain('translateX(100vw) rotate(90deg)')
    expect(css).toContain('container-type: size')
    expect(css).toContain('aspect-ratio: 16 / 9')
    expect(css).toContain('min(100cqw, calc(100cqh * 16 / 9))')
    expect(css).toContain('min(100cqh, calc(100cqw * 9 / 16))')
    expect(css).toContain('aspect-ratio: 1 / 1')
    expect(css).not.toContain('min(100cqw, 100cqh)')
    expect(css).not.toContain('68vh')
    expect(css).not.toContain('640px')
  })

  it('renders unrotated full-viewport workspace by default and locks body overflow', () => {
    document.body.style.overflow = 'scroll'
    const { unmount } = renderPage()

    const root = document.querySelector('.coloring-drawing') as HTMLElement
    expect(root).not.toHaveClass('color-drawing--rotated')
    expect(root).toHaveAttribute('data-rotated', 'false')
    expect(document.body.style.overflow).toBe('hidden')

    unmount()
    expect(document.body.style.overflow).toBe('scroll')
    document.body.style.overflow = ''
  })

  it('renders rotated wrapper in portrait, updates live on orientation change, and restores body overflow', () => {
    document.body.style.overflow = ''
    const media = mockPortraitMedia(true)
    const { unmount } = renderPage()

    const root = document.querySelector('.coloring-drawing') as HTMLElement
    expect(root).toHaveClass('coloring-drawing', 'color-drawing--rotated')
    expect(root).toHaveAttribute('data-rotated', 'true')
    expect(document.body.style.overflow).toBe('hidden')

    media.setMatches(false)
    expect(root).not.toHaveClass('color-drawing--rotated')
    expect(root).toHaveAttribute('data-rotated', 'false')
    expect(document.body.style.overflow).toBe('hidden')

    unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('maps pointer ink with clockwise rotation when rotated wrapper is active', () => {
    mockPortraitMedia(true)
    const putImageData = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      putImageData,
    } as unknown as CanvasRenderingContext2D)

    renderPage()
    const canvas = canvasRectSpy({ left: 0, top: 0, width: 360, height: 640 })

    // Vertical drag near the right side of the portrait screen maps to a
    // horizontal stroke near y=0 on the internal 1280x720 canvas.
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 480, clientY: 20 })
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 480, clientY: 100 })

    expect(putImageData).toHaveBeenCalled()
    const [imageData, destX, destY] = putImageData.mock.lastCall as [
      ImageData,
      number,
      number,
    ]
    expect(imageData.width).toBeGreaterThan(imageData.height * 3)
    expect(destY).toBeLessThan(90)
    expect(destX).toBeLessThan(80)

    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 480, clientY: 100 })
  })
})

function swatchHex(c: { r: number; g: number; b: number }): string {
  return `#${((1 << 24) + (c.r << 16) + (c.g << 8) + c.b).toString(16).slice(1)}`
}

function drawStrokeOn(canvas: HTMLCanvasElement) {
  fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 })
  fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 200, clientY: 200 })
  fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 200, clientY: 200 })
}

describe('Drawing Dynamic Island (H7 US-4)', () => {
  it('anchors every overlay with position: absolute and removes side-rail and popover CSS', () => {
    const moduleUrl: string = import.meta.url
    const css = readFileSync(
      fileURLToPath(new NodeURL('./ColoringDrawingPage.css', moduleUrl)),
      'utf8',
    )

    expect(css).not.toContain('.coloring-menu--side')
    expect(css).not.toContain('.coloring-menu--bottom')
    expect(css).not.toContain('.coloring-popover')
    expect(css.match(/position:\s*fixed/g)).toHaveLength(1)
    expect(css).toMatch(/\.coloring-island\s*\{[^}]*position:\s*absolute/s)
    expect(css).toMatch(
      /\.coloring-storage-error\s*\{[^}]*position:\s*absolute/s,
    )
    expect(css).toContain('env(safe-area-inset-bottom)')
  })

  it('renders collapsed island with the 7 main actions and no expanded controls', () => {
    renderPage()

    const island = document.querySelector('aside.coloring-island') as HTMLElement
    expect(island).not.toBeNull()
    expect(document.querySelector('.coloring-menu')).toBeNull()

    const expectedNames = [
      'Atrás',
      'Deshacer',
      'Bote de pintura',
      'Borrador',
      'Borrar todo',
      'Pinceles y colores',
      'Descargar PNG',
    ]
    for (const name of expectedNames) {
      const button = screen.getByRole('button', { name })
      expect(island.contains(button)).toBe(true)
    }
    const pillLabels = Array.from(
      island.querySelectorAll('.coloring-island-pill .coloring-island-action'),
    ).map((button) => button.getAttribute('aria-label'))
    expect(pillLabels).toEqual(expectedNames)
    expect(screen.getAllByRole('button', { name: 'Atrás' })).toHaveLength(1)
    expect(island.querySelectorAll('.coloring-island-action')).toHaveLength(7)

    expect(screen.queryByRole('button', { name: 'Lápiz' })).toBeNull()
    expect(screen.queryByRole('button', { name: '#ef4444' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Pinceles y colores' }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('expands to 4 tools, 3 sizes and 16 swatches and collapses preserving ink, canUndo and draft', () => {
    renderPage()
    const canvas = canvasRectSpy()
    drawStrokeOn(canvas)

    const island = document.querySelector('aside.coloring-island') as HTMLElement
    const pillButton = (label: string) => {
      const button = screen.getByRole('button', { name: label })
      expect(island.querySelector('.coloring-island-pill')?.contains(button)).toBe(
        true,
      )
      return button
    }

    const undoButton = pillButton('Deshacer')
    expect(undoButton).toBeEnabled()
    const eraserButton = pillButton('Borrador')
    const brushesToggle = pillButton('Pinceles y colores')
    fireEvent.click(brushesToggle)

    expect(brushesToggle).toHaveAttribute('aria-expanded', 'true')
    const tray = island.querySelector('.coloring-tray') as HTMLElement
    expect(tray).not.toBeNull()
    // Non-modal tray: no modal dialog or full-screen scrim is introduced.
    expect(tray.getAttribute('aria-modal')).toBeNull()
    expect(document.querySelector('.coloring-popover')).toBeNull()

    // Resolve tray controls once by their accessible labels/text to keep the
    // test fast under parallel workers, and spot-check getByRole parity.
    const trayButtons = Array.from(tray.querySelectorAll('button'))
    const trayButton = (label: string) => {
      const found = trayButtons.find(
        (b) => b.getAttribute('aria-label') === label || b.textContent === label,
      )
      expect(found, `tray button ${label}`).toBeTruthy()
      return found as HTMLButtonElement
    }

    const tools = ['Lápiz', 'Pincel', 'Spray', 'Bote'].map(trayButton)
    expect(tools).toHaveLength(4)
    expect(screen.getByRole('button', { name: 'Lápiz' })).toBe(tools[0])
    expect(screen.getByRole('button', { name: 'Bote' })).toBe(tools[3])
    expect(
      screen.getByRole('button', { name: 'Bote de pintura' }),
    ).not.toBe(tools[3])
    const sizes = ['S', 'M', 'L'].map(trayButton)
    expect(sizes).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'M' })).toBe(sizes[1])

    const swatches = PALETTE.map((c) => trayButton(swatchHex(c)))
    expect(swatches).toHaveLength(16)
    expect(island.querySelectorAll('.coloring-color-button')).toHaveLength(16)
    expect(screen.getByRole('button', { name: swatchHex(PALETTE[0]) })).toBe(
      swatches[0],
    )

    // Tool and color selection both exit eraser mode.
    fireEvent.click(eraserButton)
    expect(eraserButton).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trayButton('Spray'))
    expect(eraserButton).toHaveAttribute('aria-pressed', 'false')
    expect(trayButton('Spray')).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(eraserButton)
    expect(eraserButton).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trayButton(swatchHex(PALETTE[5])))
    expect(eraserButton).toHaveAttribute('aria-pressed', 'false')
    expect(trayButton(swatchHex(PALETTE[5]))).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Active tool/size state updates.
    expect(trayButton('M')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trayButton('L'))
    expect(trayButton('L')).toHaveAttribute('aria-pressed', 'true')
    expect(trayButton('M')).toHaveAttribute('aria-pressed', 'false')

    // Collapse via dedicated button: paint layer, undo history and draft intact.
    fireEvent.click(trayButton('Ocultar herramientas'))
    expect(island.querySelector('.coloring-tray')).toBeNull()
    expect(brushesToggle).toHaveAttribute('aria-expanded', 'false')
    expect(undoButton).toBeEnabled()
    expect(document.querySelector('canvas.paint-canvas')).toBe(canvas)
    expect(mockClearDraft).not.toHaveBeenCalled()

    // Brushes & Colors also toggles collapse.
    fireEvent.click(brushesToggle)
    expect(island.querySelector('.coloring-tray')).not.toBeNull()
    fireEvent.click(brushesToggle)
    expect(island.querySelector('.coloring-tray')).toBeNull()
    expect(undoButton).toBeEnabled()
  })

  it('shows Clear All double confirmation inside the island without modal scrim', () => {
    renderPage()
    const canvas = canvasRectSpy()
    drawStrokeOn(canvas)
    const undoButton = screen.getByRole('button', { name: 'Deshacer' })
    expect(undoButton).toBeEnabled()

    // Open tray first: Clear All replaces it with confirmation.
    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))
    fireEvent.click(screen.getByText('Borrar todo'))

    const dialog = screen.getByRole('alertdialog')
    const island = document.querySelector('aside.coloring-island') as HTMLElement
    expect(island.contains(dialog)).toBe(true)
    expect(document.querySelector('.coloring-popover')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Lápiz' })).toBeNull()

    // Cancel keeps the artwork and undo stack.
    fireEvent.click(screen.getByText('Cancelar'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(undoButton).toBeEnabled()
    expect(mockClearDraft).not.toHaveBeenCalled()

    // Confirm clears the draft and keeps working from the pill.
    fireEvent.click(screen.getByText('Borrar todo'))
    fireEvent.click(screen.getByText('Sí, borrar todo'))
    expect(mockClearDraft).toHaveBeenCalledWith('animals-cat')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.querySelector('canvas.paint-canvas')).toBe(canvas)
  })

  it('renders island, tray, confirm and storage alert inside the rotated root in portrait', () => {
    mockPortraitMedia(true)
    mockLoadDraft.mockImplementation(() => {
      throw new StorageError('corrupt', 'corrupt')
    })
    renderPage()

    const root = document.querySelector(
      '.coloring-drawing.color-drawing--rotated',
    ) as HTMLElement
    expect(root).not.toBeNull()
    expect(root.contains(screen.getByRole('alert'))).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))
    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo' }))
    expect(root.contains(screen.getByRole('alertdialog'))).toBe(true)
    expect(root.contains(screen.getByRole('button', { name: 'Atrás' }))).toBe(true)
  })

  it('renders island controls in English with stable labels', () => {
    localStorage.setItem('geduma_kids_language', 'en')
    renderPage()

    for (const name of [
      'Back',
      'Undo',
      'Paint bucket',
      'Eraser',
      'Clear All',
      'Brushes & Colors',
      'Download PNG',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }

    fireEvent.click(screen.getByRole('button', { name: 'Brushes & Colors' }))
    for (const name of ['Pencil', 'Brush', 'Spray', 'Bucket', 'S', 'M', 'L']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Hide tools' }))
    expect(screen.queryByRole('button', { name: 'Pencil' })).toBeNull()
  })
})

describe('tray collapse cross icon (H8 US-4)', () => {
  it('uses a cross path on the collapse button and still closes the tray', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))
    const collapse = screen.getByRole('button', {
      name: 'Ocultar herramientas',
    })
    expect(collapse).toHaveClass('coloring-tray-collapse')
    expect(collapse.querySelector('svg path')).toHaveAttribute(
      'd',
      'M18 6 6 18M6 6l12 12',
    )
    expect(collapse.querySelector('.visually-hidden')).toHaveTextContent(
      'Ocultar herramientas',
    )

    fireEvent.click(collapse)
    expect(document.querySelector('.coloring-tray')).toBeNull()
  })
})

describe('Paint bucket mode (H8 US-3)', () => {
  const OriginalImage = globalThis.Image
  let putImageDataSpy = vi.fn()
  let clearRectSpy = vi.fn()
  let drawImageSpy = vi.fn()
  let getImageDataSpy = vi.fn()
  let getContextSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    putImageDataSpy = vi.fn()
    clearRectSpy = vi.fn()
    drawImageSpy = vi.fn()
    getImageDataSpy = vi.fn(
      (_x: number, _y: number, w = 1280, h = 720) =>
        ({
          data: new Uint8ClampedArray(w * h * 4),
          width: w,
          height: h,
        }) as unknown as ImageData,
    )
    getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({
        clearRect: clearRectSpy,
        drawImage: drawImageSpy,
        putImageData: putImageDataSpy,
        getImageData: getImageDataSpy,
      } as unknown as CanvasRenderingContext2D)

    // The SVG mask effect assigns src before onload, so fire load on a microtask.
    class MaskImageStub {
      onload: ((event: Event) => void) | null = null
      onerror: ((event: Event) => void) | null = null
      private _src = ''
      get src(): string {
        return this._src
      }
      set src(value: string) {
        this._src = value
        queueMicrotask(() => this.onload?.(new Event('load')))
      }
    }
    globalThis.Image = MaskImageStub as unknown as typeof Image
  })

  afterEach(() => {
    globalThis.Image = OriginalImage
  })

  async function renderWithMask() {
    const utils = renderPage()
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return utils
  }

  function tap(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX, clientY })
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX, clientY })
  }

  it('exposes a paint bucket pill action with aria-pressed=false by default', async () => {
    await renderWithMask()

    const bucket = screen.getByRole('button', { name: 'Bote de pintura' })
    expect(bucket).toHaveClass('coloring-island-action')
    expect(bucket.closest('.coloring-island-pill')).not.toBeNull()
    expect(bucket).toHaveAttribute('aria-pressed', 'false')
  })

  it('fills the tapped region with the active color without starting a stroke', async () => {
    const fillSpy = vi
      .spyOn(PaintEngine.prototype, 'fill')
      .mockReturnValue({ ok: true, rect: { x: 10, y: 10, w: 100, h: 100 } })
    const beginSpy = vi.spyOn(PaintEngine.prototype, 'beginStroke')
    await renderWithMask()

    const bucket = screen.getByRole('button', { name: 'Bote de pintura' })
    fireEvent.click(bucket)
    expect(bucket).toHaveAttribute('aria-pressed', 'true')
    expect(bucket).toHaveClass('coloring-island-action--active')

    tap(canvasRectSpy(), 100, 100)
    expect(fillSpy).toHaveBeenCalledTimes(1)
    expect(fillSpy).toHaveBeenCalledWith(
      200,
      200,
      DEFAULT_COLOR,
      expect.anything(),
    )
    expect(beginSpy).not.toHaveBeenCalled()
    expect(mockSaveDraft).toHaveBeenCalledTimes(1)

    // Picking another swatch keeps bucket mode active and updates the fill color.
    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))
    fireEvent.click(screen.getByRole('button', { name: swatchHex(PALETTE[5]) }))
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar herramientas' }))
    expect(bucket).toHaveAttribute('aria-pressed', 'true')

    tap(canvasRectSpy(), 50, 50)
    expect(fillSpy).toHaveBeenCalledTimes(2)
    expect(fillSpy).toHaveBeenLastCalledWith(
      100,
      100,
      PALETTE[5],
      expect.anything(),
    )
    expect(beginSpy).not.toHaveBeenCalled()
  })

  it('never starts a stroke, paints or fills while dragging in bucket mode', async () => {
    const fillSpy = vi
      .spyOn(PaintEngine.prototype, 'fill')
      .mockReturnValue({ ok: true, rect: { x: 10, y: 10, w: 100, h: 100 } })
    const beginSpy = vi.spyOn(PaintEngine.prototype, 'beginStroke')
    await renderWithMask()

    fireEvent.click(screen.getByRole('button', { name: 'Bote de pintura' }))
    const canvas = canvasRectSpy()
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 300, clientY: 300 })
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 300, clientY: 300 })

    expect(beginSpy).not.toHaveBeenCalled()
    expect(fillSpy).not.toHaveBeenCalled()
    expect(putImageDataSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(mockSaveDraft).not.toHaveBeenCalled()
  })

  it('still fills once on sub-threshold jitter in bucket mode', async () => {
    const fillSpy = vi
      .spyOn(PaintEngine.prototype, 'fill')
      .mockReturnValue({ ok: true, rect: { x: 10, y: 10, w: 100, h: 100 } })
    const beginSpy = vi.spyOn(PaintEngine.prototype, 'beginStroke')
    await renderWithMask()

    fireEvent.click(screen.getByRole('button', { name: 'Bote de pintura' }))
    const canvas = canvasRectSpy()
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 })
    // 1px client jitter = 2 internal px per axis -> 8 <= 25 internal px².
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 101, clientY: 101 })
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 101, clientY: 101 })

    expect(beginSpy).not.toHaveBeenCalled()
    expect(fillSpy).toHaveBeenCalledTimes(1)
    expect(fillSpy).toHaveBeenCalledWith(
      202,
      202,
      DEFAULT_COLOR,
      expect.anything(),
    )
  })

  it('paints a single dab and autosaves on brush tap without filling', async () => {
    const fillSpy = vi.spyOn(PaintEngine.prototype, 'fill')
    await renderWithMask()

    const canvas = canvasRectSpy()
    tap(canvas, 100, 100)

    expect(fillSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    expect(mockSaveDraft).toHaveBeenCalledTimes(1)
  })

  it('paints a single eraser dab and autosaves on eraser tap without filling', async () => {
    const fillSpy = vi.spyOn(PaintEngine.prototype, 'fill')
    await renderWithMask()

    fireEvent.click(screen.getByRole('button', { name: 'Borrador' }))
    tap(canvasRectSpy(), 100, 100)

    expect(fillSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    expect(mockSaveDraft).toHaveBeenCalledTimes(1)
  })

  it('clears eraser mode and clear-all confirmation when bucket is activated', async () => {
    await renderWithMask()

    const bucket = screen.getByRole('button', { name: 'Bote de pintura' })
    const eraser = screen.getByRole('button', { name: 'Borrador' })
    fireEvent.click(eraser)
    expect(eraser).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    fireEvent.click(bucket)
    expect(bucket).toHaveAttribute('aria-pressed', 'true')
    expect(eraser).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('disables sizes in bucket mode and re-enables them when Spray is selected', async () => {
    await renderWithMask()

    const bucket = screen.getByRole('button', { name: 'Bote de pintura' })
    const eraser = screen.getByRole('button', { name: 'Borrador' })
    fireEvent.click(eraser)
    fireEvent.click(bucket)
    expect(eraser).toHaveAttribute('aria-pressed', 'false')
    expect(bucket).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(eraser)
    expect(bucket).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(bucket)
    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))
    for (const sizeName of ['S', 'M', 'L']) {
      expect(screen.getByRole('button', { name: sizeName })).toBeDisabled()
    }
    fireEvent.click(screen.getByRole('button', { name: 'L' }))
    expect(bucket).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Spray' }))
    expect(bucket).toHaveAttribute('aria-pressed', 'false')
    for (const sizeName of ['S', 'M', 'L']) {
      expect(screen.getByRole('button', { name: sizeName })).toBeEnabled()
    }
  })

  it('rasterizes the SVG mask centered onto a 1280x720 offscreen canvas', async () => {
    await renderWithMask()

    expect(clearRectSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    expect(drawImageSpy).toHaveBeenCalledWith(
      expect.anything(),
      280,
      0,
      720,
      720,
    )
    expect(getImageDataSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    const offscreenCanvases = getContextSpy.mock.instances.filter(
      (el: unknown) =>
        !(el as HTMLCanvasElement).classList.contains('paint-canvas'),
    ) as HTMLCanvasElement[]
    expect(offscreenCanvases.length).toBeGreaterThan(0)
    for (const off of offscreenCanvases) {
      expect(off.width).toBe(1280)
      expect(off.height).toBe(720)
    }
  })

  it('toggles tray Bote without closing the tray, updates active states and colored drops', async () => {
    await renderWithMask()
    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))

    const tray = document.querySelector('.coloring-tray') as HTMLElement
    const islandBucket = screen.getByRole('button', { name: 'Bote de pintura' })
    const trayBucket = screen.getByRole('button', { name: 'Bote' })
    const trayPencil = screen.getByRole('button', { name: 'Lápiz' })
    const trayBrush = screen.getByRole('button', { name: 'Pincel' })
    const traySpray = screen.getByRole('button', { name: 'Spray' })
    const defaultHex = swatchHex(DEFAULT_COLOR)

    expect(trayBucket).toHaveAttribute('aria-pressed', 'false')
    expect(trayPencil).toHaveAttribute('aria-pressed', 'false')
    expect(trayBrush).toHaveAttribute('aria-pressed', 'true')
    expect(traySpray).toHaveAttribute('aria-pressed', 'false')
    expect(islandBucket.querySelector('.coloring-bucket-drop')).toHaveAttribute(
      'fill',
      defaultHex,
    )
    expect(trayBucket.querySelector('.coloring-bucket-drop')).toHaveAttribute(
      'fill',
      defaultHex,
    )

    fireEvent.click(trayBucket)
    expect(document.querySelector('.coloring-tray')).toBe(tray)
    expect(trayBucket).toHaveAttribute('aria-pressed', 'true')
    expect(trayBucket).toHaveClass('coloring-tool-button--active')
    expect(islandBucket).toHaveAttribute('aria-pressed', 'true')
    expect(trayPencil).toHaveAttribute('aria-pressed', 'false')
    expect(trayPencil).not.toHaveClass('coloring-tool-button--active')
    expect(trayBrush).toHaveAttribute('aria-pressed', 'false')
    expect(traySpray).toHaveAttribute('aria-pressed', 'false')
    for (const sizeName of ['S', 'M', 'L']) {
      expect(screen.getByRole('button', { name: sizeName })).toBeDisabled()
    }

    const nextHex = swatchHex(PALETTE[5])
    fireEvent.click(screen.getByRole('button', { name: nextHex }))
    expect(trayBucket).toHaveAttribute('aria-pressed', 'true')
    expect(islandBucket).toHaveAttribute('aria-pressed', 'true')
    expect(islandBucket.querySelector('.coloring-bucket-drop')).toHaveAttribute(
      'fill',
      nextHex,
    )
    expect(trayBucket.querySelector('.coloring-bucket-drop')).toHaveAttribute(
      'fill',
      nextHex,
    )
    for (const drop of Array.from(
      document.querySelectorAll('.coloring-bucket-drop'),
    )) {
      expect(drop).toHaveAttribute('stroke', '#20202d')
      expect(drop).toHaveAttribute('stroke-width', '1.5')
    }

    fireEvent.click(screen.getByRole('button', { name: 'Borrador' }))
    expect(trayBucket).toHaveAttribute('aria-pressed', 'false')
    expect(trayPencil).toHaveAttribute('aria-pressed', 'false')
    expect(trayBrush).toHaveAttribute('aria-pressed', 'false')
    expect(traySpray).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(trayBucket)
    expect(trayBucket).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.coloring-tray')).toBe(tray)
    fireEvent.click(trayBucket)
    expect(trayBucket).toHaveAttribute('aria-pressed', 'false')
    expect(islandBucket).toHaveAttribute('aria-pressed', 'false')
    expect(document.querySelector('.coloring-tray')).toBe(tray)
    for (const sizeName of ['S', 'M', 'L']) {
      expect(screen.getByRole('button', { name: sizeName })).toBeEnabled()
    }
  })

  it('paints real unmocked pixels on a transparent mask and recolors with a new swatch', async () => {
    // Transparent background (alpha=0) with an opaque dark ring around
    // (640,360), matching the rasterized SVG masks used by the real page.
    getContextSpy.mockReturnValue({
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      putImageData: putImageDataSpy,
      getImageData: (_x: number, _y: number, w = 1280, h = 720) => {
        const data = new Uint8ClampedArray(w * h * 4)
        const setLine = (x: number, y: number) => {
          const i = (y * w + x) * 4
          data[i] = 17
          data[i + 1] = 24
          data[i + 2] = 39
          data[i + 3] = 255
        }
        for (let x = 400; x <= 880; x++) {
          setLine(x, 100)
          setLine(x, 620)
        }
        for (let y = 100; y <= 620; y++) {
          setLine(400, y)
          setLine(880, y)
        }
        return { width: w, height: h, data } as unknown as ImageData
      },
    } as unknown as CanvasRenderingContext2D)

    await renderWithMask()
    const canvas = canvasRectSpy()
    const undoButton = screen.getByRole('button', { name: 'Deshacer' })
    fireEvent.click(screen.getByRole('button', { name: 'Bote de pintura' }))

    tap(canvas, 320, 180) // -> internal (640, 360) inside the ring
    expect(undoButton).toBeEnabled()
    expect(mockSaveDraft).toHaveBeenCalledTimes(1)

    function paintedPixelAt(x: number, y: number): number[] | null {
      let found: number[] | null = null
      for (const call of putImageDataSpy.mock.calls) {
        const [img, dx, dy] = call as [ImageData, number, number]
        const lx = x - dx
        const ly = y - dy
        if (lx < 0 || ly < 0 || lx >= img.width || ly >= img.height) continue
        const i = (ly * img.width + lx) * 4
        found = [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]]
      }
      return found
    }

    expect(paintedPixelAt(640, 360)).toEqual([
      DEFAULT_COLOR.r,
      DEFAULT_COLOR.g,
      DEFAULT_COLOR.b,
      255,
    ])
    expect(paintedPixelAt(50, 360)).not.toEqual([
      DEFAULT_COLOR.r,
      DEFAULT_COLOR.g,
      DEFAULT_COLOR.b,
      255,
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Pinceles y colores' }))
    fireEvent.click(screen.getByRole('button', { name: swatchHex(PALETTE[5]) }))
    expect(screen.getByRole('button', { name: 'Bote de pintura' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen
        .getByRole('button', { name: 'Bote de pintura' })
        .querySelector('.coloring-bucket-drop'),
    ).toHaveAttribute('fill', swatchHex(PALETTE[5]))

    putImageDataSpy.mockClear()
    tap(canvas, 320, 180)
    expect(mockSaveDraft).toHaveBeenCalledTimes(2)
    expect(paintedPixelAt(640, 360)).toEqual([
      PALETTE[5].r,
      PALETTE[5].g,
      PALETTE[5].b,
      255,
    ])
  })

  it('localizes bucketShort for the tray Bote button in Spanish and English', () => {
    expect(t('coloring.canvas.bucketShort', 'es')).toBe('Bote')
    expect(t('coloring.canvas.bucketShort', 'en')).toBe('Bucket')
    expect(t('coloring.canvas.bucket', 'es')).toBe('Bote de pintura')
    expect(t('coloring.canvas.bucket', 'en')).toBe('Paint bucket')
  })
})

describe('16:9 draft restore (H10)', () => {
  const OriginalImage = globalThis.Image
  let fillRectSpy = vi.fn()
  let drawImageSpy = vi.fn()
  let getImageDataSpy = vi.fn()
  let draftCtx: { fillStyle: string; [key: string]: unknown }

  beforeEach(() => {
    fillRectSpy = vi.fn()
    drawImageSpy = vi.fn()
    getImageDataSpy = vi.fn(
      (_x: number, _y: number, w = 1280, h = 720) =>
        ({
          data: new Uint8ClampedArray(w * h * 4),
          width: w,
          height: h,
        }) as unknown as ImageData,
    )
    draftCtx = {
      fillStyle: '',
      clearRect: vi.fn(),
      fillRect: fillRectSpy,
      drawImage: drawImageSpy,
      putImageData: vi.fn(),
      getImageData: getImageDataSpy,
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      draftCtx as unknown as CanvasRenderingContext2D,
    )
  })

  afterEach(() => {
    globalThis.Image = OriginalImage
  })

  function draftImageStub(naturalWidth: number, naturalHeight: number, load = true) {
    class DraftImageStub {
      onload: ((event: Event) => void) | null = null
      onerror: ((event: Event) => void) | null = null
      width = 0
      height = 0
      naturalWidth = naturalWidth
      naturalHeight = naturalHeight
      private _src = ''
      get src(): string {
        return this._src
      }
      set src(value: string) {
        this._src = value
        queueMicrotask(() => {
          if (load) this.onload?.(new Event('load'))
          else this.onerror?.(new Event('error'))
        })
      }
    }
    globalThis.Image = DraftImageStub as unknown as typeof Image
  }

  async function renderWithDraft() {
    const utils = renderPage()
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return utils
  }

  it('centers a legacy 1024x1024 draft over white paper on a 1280x720 canvas', async () => {
    mockLoadDraft.mockReturnValue('data:image/png;base64,legacy')
    draftImageStub(1024, 1024)
    const restoreSpy = vi.spyOn(PaintEngine.prototype, 'restoreLayer')

    await renderWithDraft()

    expect(draftCtx.fillStyle).toBe('#ffffff')
    expect(fillRectSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    expect(drawImageSpy).toHaveBeenCalledWith(
      expect.anything(),
      280,
      0,
      720,
      720,
    )
    expect(getImageDataSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    expect(restoreSpy).toHaveBeenCalledWith(
      expect.objectContaining({ width: 1280, height: 720 }),
    )
  })

  it('restores a current 1280x720 draft 1:1', async () => {
    mockLoadDraft.mockReturnValue('data:image/png;base64,current')
    draftImageStub(1280, 720)

    await renderWithDraft()

    expect(draftCtx.fillStyle).toBe('#ffffff')
    expect(fillRectSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    expect(drawImageSpy).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      1280,
      720,
    )
  })

  it('ignores a draft image decode error without crashing', async () => {
    mockLoadDraft.mockReturnValue('data:image/png;base64,corrupt')
    draftImageStub(1024, 1024, false)

    await expect(renderWithDraft()).resolves.toBeTruthy()
    expect(fillRectSpy).not.toHaveBeenCalled()
  })
})

describe('free-draw blank canvas (H11)', () => {
  const OriginalImage = globalThis.Image
  const BLANK_ROUTE = '/coloring/free-draw/free-draw-blank'
  let putImageDataSpy = vi.fn()
  let clearRectSpy = vi.fn()
  let drawImageSpy = vi.fn()
  let fillRectSpy = vi.fn()
  let getImageDataSpy = vi.fn()

  beforeEach(() => {
    putImageDataSpy = vi.fn()
    clearRectSpy = vi.fn()
    drawImageSpy = vi.fn()
    fillRectSpy = vi.fn()
    getImageDataSpy = vi.fn(
      (_x: number, _y: number, w = 1280, h = 720) =>
        ({
          data: new Uint8ClampedArray(w * h * 4),
          width: w,
          height: h,
        }) as unknown as ImageData,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({
        fillStyle: '',
        clearRect: clearRectSpy,
        fillRect: fillRectSpy,
        drawImage: drawImageSpy,
        putImageData: putImageDataSpy,
        getImageData: getImageDataSpy,
      } as unknown as CanvasRenderingContext2D)

    class ImmediateImageStub {
      onload: ((event: Event) => void) | null = null
      onerror: ((event: Event) => void) | null = null
      width = 0
      height = 0
      naturalWidth = 1280
      naturalHeight = 720
      private _src = ''
      get src(): string {
        return this._src
      }
      set src(value: string) {
        this._src = value
        queueMicrotask(() => this.onload?.(new Event('load')))
      }
    }
    globalThis.Image = ImmediateImageStub as unknown as typeof Image
  })

  afterEach(() => {
    globalThis.Image = OriginalImage
  })

  async function renderBlank() {
    const utils = renderPage(BLANK_ROUTE)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return utils
  }

  function tap(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX, clientY })
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX, clientY })
  }

  it('renders the 1280x720 workspace with title and subtitle but no line art or comingSoon', async () => {
    await renderBlank()

    expect(screen.getByText('Lienzo en blanco')).toBeInTheDocument()
    expect(screen.getByText('Dibujo libre')).toBeInTheDocument()
    const canvas = document.querySelector('canvas.paint-canvas') as HTMLCanvasElement
    expect(canvas).not.toBeNull()
    expect(canvas).toHaveAttribute('width', '1280')
    expect(canvas).toHaveAttribute('height', '720')
    expect(document.querySelector('.line-art')).toBeNull()
    expect(screen.queryByText('El estudio de colorear abre próximamente')).toBeNull()
    expect(screen.getByRole('button', { name: 'Bote de pintura' })).toBeInTheDocument()
  })

  it('initializes an all-transparent 1280x720 mask so bucket taps fill freely', async () => {
    const fillSpy = vi.spyOn(PaintEngine.prototype, 'fill')
    await renderBlank()

    expect(clearRectSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    expect(getImageDataSpy).toHaveBeenCalledWith(0, 0, 1280, 720)
    expect(drawImageSpy).not.toHaveBeenCalled()
    const mask = getImageDataSpy.mock.results[0].value as ImageData
    expect(mask.width).toBe(1280)
    expect(mask.height).toBe(720)
    expect(mask.data.every((byte) => byte === 0)).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Bote de pintura' }))
    tap(canvasRectSpy(), 100, 100)

    expect(fillSpy).toHaveBeenCalledTimes(1)
    expect(fillSpy.mock.calls[0][3]).toBe(mask)
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()
    expect(mockSaveDraft.mock.calls[0][0]).toBe('free-draw-blank')
  })

  it('loads and restores the draft stored under free-draw-blank', async () => {
    mockLoadDraft.mockReturnValue('data:image/png;base64,blank-draft')
    const restoreSpy = vi.spyOn(PaintEngine.prototype, 'restoreLayer')

    await renderBlank()

    expect(mockLoadDraft).toHaveBeenCalledWith('free-draw-blank')
    expect(restoreSpy).toHaveBeenCalledWith(
      expect.objectContaining({ width: 1280, height: 720 }),
    )
  })

  it('autosaves strokes, exports a 1280x720 PNG and navigates back to the free-draw category', async () => {
    const { getLocation } = await renderBlank()

    drawStrokeOn(canvasRectSpy())
    expect(mockSaveDraft.mock.calls[0][0]).toBe('free-draw-blank')

    fireEvent.click(screen.getByRole('button', { name: 'Descargar PNG' }))
    expect(mockFlattenArtwork).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ width: 1280, height: 720 }),
      1280,
      720,
      'image/png',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }))
    await waitFor(() => expect(getLocation()).toBe('/coloring/free-draw'))
  })
})
