// Geduma Kids Library — Coloring drawing page (H7 + H10 + H11).
//
// Real canvas: 1280x720 internal paint layer with an optional centered 1:1 SVG
// line-art overlay (pointer-events: none), tap-to-fill magic fill,
// drag-to-paint freehand, undo ≥ 20 steps, Clear All double confirmation, and a
// floating bottom Dynamic Island that expands into a non-modal tools/colors tray.
// H11: blank canvas items skip the SVG overlay and use a fully transparent mask.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getStoredLang, t, type Lang } from '../../../i18n'
import { getCategory, getDrawing } from '../data/catalog'
import { isDrawingReady } from '../data/catalog'
import { PaintEngine, type PaintColor, type PaintSize, type PaintTool } from '../canvas/engine'
import {
  saveDraft,
  loadDraft,
  clearDraft,
  flattenArtwork,
  StorageError,
  isStorageError,
} from '../storage'
import { getDrawingSvgUrl } from '../data/svg-urls'
import { DEFAULT_COLOR, PALETTE } from '../canvas/palette'
import { clientToCanvasPoint } from '../canvas/coordinates'
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  ARTWORK_SIZE,
  ARTWORK_OFFSET_X,
} from '../canvas/dimensions'
import './ColoringDrawingPage.css'

export default function ColoringDrawingPage() {
  // ---------------------------------------------------------------
  // All React hooks are unconditional and run before any early return.
  // ---------------------------------------------------------------
  const [lang] = useState<Lang>(getStoredLang)
  const { categoryId, drawingId } = useParams<{
    categoryId: string
    drawingId: string
  }>()

  // UI state
  const [tool, setTool] = useState<PaintTool>('brush')
  const [size, setSize] = useState<PaintSize>('m')
  const [color, setColor] = useState<PaintColor>(DEFAULT_COLOR)
  const [eraserMode, setEraserMode] = useState(false)
  const [bucketMode, setBucketMode] = useState(false)
  const [trayOpen, setTrayOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [canUndo, setCanUndo] = useState(false)
  const portraitQuery = useMemo(
    () => window.matchMedia('(orientation: portrait)'),
    [],
  )
  const [rotated, setRotated] = useState<boolean>(() => portraitQuery.matches)

  // Draft persistence + storage errors.
  //
  // `drawingId` is `string | undefined` per `useParams`, but this page only
  // renders for a valid drawing (see the not-found guard below), so every
  // storage call below happens with a defined `drawingId`.
  const navigate = useNavigate()
  const [storageError, setStorageError] = useState<StorageError | null>(null)

  // Persist the paint layer after every stroke, fill or Clear All so the
  // drawing survives reloads. Never crashes: storage errors are shown as a
  // localized banner and the on-screen artwork is left untouched.
  const autosave = useCallback(() => {
    try {
      const canvas = canvasRef.current
      if (!canvas) return
      saveDraft(drawingId!, canvas.toDataURL('image/png'))
    } catch (err) {
      if (isStorageError(err)) setStorageError(err)
    }
  }, [drawingId])

  // Back simply navigates: autosave already keeps the draft for this drawing.
  const handleBack = useCallback(() => {
    navigate(`/coloring/${categoryId}`)
  }, [categoryId, navigate])

  // Engine + canvas
  const engineRef = useRef(new PaintEngine(CANVAS_WIDTH, CANVAS_HEIGHT))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const maskRef = useRef<ImageData | null>(null)
  const svgImageRef = useRef<HTMLImageElement | null>(null)

  // Pointer state (one active pointer at a time)
  const pointerRef = useRef<{
    activeId: number | null
    downX: number
    downY: number
    moved: boolean
    downTime: number
  }>({ activeId: null, downX: 0, downY: 0, moved: false, downTime: 0 })

  const blit = useCallback((rect: { x: number; y: number; w: number; h: number }) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const img = engineRef.current.getImageData(rect)
    const native = new ImageData(
      new Uint8ClampedArray(img.data),
      img.width,
      img.height,
    )
    ctx.putImageData(native, rect.x, rect.y)
  }, [])

  const commitFrame = useCallback(() => {
    const frame = engineRef.current.takeDisplayFrame()
    if (frame) blit(frame.rect)
  }, [blit])

  useEffect(() => {
    const handleChange = (event: MediaQueryListEvent) => {
      const next =
        typeof event.matches === 'boolean'
          ? event.matches
          : portraitQuery.matches
      setRotated(next)
    }
    portraitQuery.addEventListener('change', handleChange)
    return () => portraitQuery.removeEventListener('change', handleChange)
  }, [portraitQuery])

  // Derived values (plain functions, safe to compute before effects).
  const category = getCategory(categoryId ?? '')
  const drawing =
    categoryId && drawingId ? getDrawing(categoryId, drawingId) : undefined
  const ready = isDrawingReady(drawing?.id ?? '')
  const isBlank = drawing?.blank === true
  const svgUrl = ready && !isBlank ? getDrawingSvgUrl(drawing?.id ?? '') : undefined
  const workspaceActive = Boolean(category && drawing && ready && (isBlank || svgUrl))

  // Lock page scroll while the drawing workspace is mounted and restore the
  // exact previous inline overflow value when leaving the page.
  useEffect(() => {
    if (!workspaceActive) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [workspaceActive])

  // US-7: block native touch gestures on the canvas container only, so card
  // grids elsewhere keep their normal scrolling.
  useEffect(() => {
    const wrap = canvasWrapRef.current
    if (!wrap) return
    const preventTouchMove = (e: TouchEvent) => e.preventDefault()
    wrap.addEventListener('touchmove', preventTouchMove, { passive: false })
    return () => wrap.removeEventListener('touchmove', preventTouchMove)
  }, [workspaceActive])

  const toInternal = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = canvasRef.current
      if (!canvas) return { x: clientX, y: clientY }
      const rect = canvas.getBoundingClientRect()
      return clientToCanvasPoint(
        clientX,
        clientY,
        rect,
        rotated,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
      )
    },
    [rotated],
  )

  const beginPaint = useCallback(
    (x: number, y: number) => {
      const engine = engineRef.current
      if (eraserMode) {
        engine.beginStroke(x, y, {
          tool: 'brush',
          size,
          color: { r: 255, g: 255, b: 255, a: 255 },
          eraser: true,
        })
      } else {
        engine.beginStroke(x, y, { tool, size, color })
      }
      commitFrame()
    },
    [eraserMode, size, tool, color, commitFrame],
  )

  const addPaintPoint = useCallback((x: number, y: number) => {
    engineRef.current.addPoint(x, y)
  }, [])

  const finishStroke = useCallback(() => {
    const result = engineRef.current.endStroke()
    if (result) commitFrame()
    setCanUndo(engineRef.current.canUndo())
    autosave()
  }, [commitFrame, autosave])

  const doMagicFill = useCallback(
    (x: number, y: number) => {
      const mask = maskRef.current
      if (!mask) return
      const result = engineRef.current.fill(x, y, color, mask)
      if (result.ok && result.rect) {
        commitFrame()
        setCanUndo(engineRef.current.canUndo())
        autosave()
      }
    },
    [color, commitFrame, autosave],
  )

  const doUndo = useCallback(() => {
    const rect = engineRef.current.undo()
    if (rect) blit(rect)
    setCanUndo(engineRef.current.canUndo())
  }, [blit])

  const doClearAll = useCallback(() => {
    engineRef.current.clearAll()
    commitFrame()
    setCanUndo(engineRef.current.canUndo())
    // Clear All wipes the draft too: nothing to restore on reopen.
    try {
      clearDraft(drawingId!)
    } catch (err) {
      if (isStorageError(err)) setStorageError(err)
    }
  }, [commitFrame, drawingId])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      // White background, colors and outlines: paint layer + line-art mask.
      const paint = engineRef.current.getImageData()
      const url = flattenArtwork(
        paint,
        maskRef.current,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
        'image/png',
      )
      const a = document.createElement('a')
      a.href = url
      a.download = `geduma-${drawingId}-${Date.now()}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setStorageError(null)
    } catch (err) {
      if (isStorageError(err)) {
        setStorageError(err)
      } else {
        setStorageError(
          new StorageError('corrupt', t('coloring.storageCorrupt', lang)),
        )
      }
    }
  }, [drawingId, lang])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const p = pointerRef.current
      if (p.activeId !== null && p.activeId !== e.pointerId) return
      p.activeId = e.pointerId
      canvas.setPointerCapture(e.pointerId)
      const { x, y } = toInternal(e.clientX, e.clientY)
      p.downX = x
      p.downY = y
      p.moved = false
      p.downTime = performance.now()
    },
    [toInternal],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      const p = pointerRef.current
      if (p.activeId !== e.pointerId) return
      // Bucket mode tracks drag distance without painting; fills are tap-only.
      const { x, y } = toInternal(e.clientX, e.clientY)
      const dx = x - p.downX
      const dy = y - p.downY
      if (dx * dx + dy * dy > 25) {
        p.moved = true
        if (bucketMode) return
        if (!engineRef.current.isDrawing()) {
          beginPaint(p.downX, p.downY)
        }
        addPaintPoint(x, y)
        // US-1: blit the engine's dirty rect on every move so the stroke
        // appears while the finger drags, not only on finger lift.
        commitFrame()
      }
    },
    [toInternal, bucketMode, beginPaint, addPaintPoint, commitFrame],
  )

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      const p = pointerRef.current
      if (p.activeId !== e.pointerId) return
      p.activeId = null
      const canvas = canvasRef.current
      canvas?.releasePointerCapture(e.pointerId)
      if (engineRef.current.isDrawing()) {
        finishStroke()
      } else if (bucketMode) {
        if (!p.moved) {
          const { x, y } = toInternal(e.clientX, e.clientY)
          doMagicFill(x, y)
        }
      } else {
        const { x, y } = toInternal(e.clientX, e.clientY)
        beginPaint(x, y)
        finishStroke()
      }
    },
    [toInternal, bucketMode, finishStroke, doMagicFill, beginPaint],
  )

  const handlePointerCancel = useCallback(() => {
    const p = pointerRef.current
    if (p.activeId === null) return
    const engine = engineRef.current
    if (engine.isDrawing()) {
      engine.cancelStroke()
    }
    p.activeId = null
  }, [])

  // Load SVG and rasterize it to the magic-fill mask (offscreen). Blank canvas
  // items use an all-transparent 1280x720 mask so bucket taps fill anywhere.
  useEffect(() => {
    if (!ready) return
    if (isBlank) {
      const off = document.createElement('canvas')
      off.width = CANVAS_WIDTH
      off.height = CANVAS_HEIGHT
      const ctx = off.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      maskRef.current = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      svgImageRef.current = null
      return () => {
        maskRef.current = null
      }
    }
    if (!svgUrl) return
    let cancelled = false
    const off = document.createElement('canvas')
    off.width = CANVAS_WIDTH
    off.height = CANVAS_HEIGHT
    const img = new Image()
    img.width = ARTWORK_SIZE
    img.height = ARTWORK_SIZE
    svgImageRef.current = img
    img.onload = () => {
      if (cancelled) return
      const ctx = off.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      ctx.drawImage(img, ARTWORK_OFFSET_X, 0, ARTWORK_SIZE, ARTWORK_SIZE)
      maskRef.current = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    }
    img.onerror = () => {}
    img.src = svgUrl
    return () => {
      cancelled = true
      svgImageRef.current = null
      maskRef.current = null
    }
  }, [svgUrl, isBlank, ready])

  // Restore the paint layer from the draft when the drawing (re)opens. Undo
  // history is intentionally not restored: only the paint layer comes back.
  useEffect(() => {
    if (!workspaceActive) return
    let cancelled = false
    try {
      const stored = loadDraft(drawingId!)
      if (!stored) return
      const img = new Image()
      img.onload = () => {
        if (cancelled) return
        try {
          const off = document.createElement('canvas')
          off.width = CANVAS_WIDTH
          off.height = CANVAS_HEIGHT
          const octx = off.getContext('2d')
          if (!octx) return
          octx.fillStyle = '#ffffff'
          octx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
          if (
            img.naturalWidth === CANVAS_WIDTH &&
            img.naturalHeight === CANVAS_HEIGHT
          ) {
            octx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
          } else {
            octx.drawImage(
              img,
              ARTWORK_OFFSET_X,
              0,
              ARTWORK_SIZE,
              ARTWORK_SIZE,
            )
          }
          const id = octx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
          engineRef.current.restoreLayer(id)
          const ctx = canvasRef.current?.getContext('2d')
          if (ctx) ctx.putImageData(id, 0, 0)
        } catch {
          // A draft that cannot be decoded or restored leaves the canvas blank;
          // never crash on corrupt data.
        }
      }
      // A draft that cannot be decoded leaves the canvas blank; never crash.
      img.onerror = () => {}
      img.src = stored
    } catch (err) {
      if (isStorageError(err)) setStorageError(err)
    }
    return () => {
      cancelled = true
    }
  }, [drawingId, workspaceActive, isBlank])

  if (!category || !drawing) {
    return (
      <div className="coloring-drawing not-found">
        <h1>{t('coloring.back', lang)}</h1>
        <p>Dibujo no encontrado / Drawing not found</p>
      </div>
    )
  }

  if (!ready || (!isBlank && !svgUrl)) {
    return (
      <div className="coloring-drawing not-found">
        <h1>{t('coloring.canvas.disabledHint', lang)}</h1>
        <p>{t('coloring.canvas.comingSoon', lang)}</p>
      </div>
    )
  }

  // ---------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------
  const bucketHex = `#${((1 << 24) + (color.r << 16) + (color.g << 8) + color.b)
    .toString(16)
    .slice(1)}`

  const svgIconProps = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  } as const

  return (
    <div
      className={
        rotated
          ? 'coloring-drawing color-drawing--rotated'
          : 'coloring-drawing'
      }
      data-rotated={rotated ? 'true' : 'false'}
      lang={lang}
    >
      <header className="coloring-drawing-header">
        <div className="coloring-drawing-heading">
          <h1 className="coloring-drawing-title">{t(drawing.titleKey, lang)}</h1>
          <p className="coloring-drawing-subtitle">
            {t(category.titleKey, lang)}
          </p>
        </div>
      </header>

      {storageError && (
        <div className="coloring-storage-error" role="alert" aria-live="polite">
          <span role="img" aria-hidden="true">⚠️</span>
          <span className="coloring-storage-error-message">
            {storageError.kind === 'quota'
              ? t('coloring.storageQuota', lang)
              : t('coloring.storageCorrupt', lang)}
          </span>
          <button
            type="button"
            className="coloring-storage-error-close"
            onClick={() => setStorageError(null)}
          >
            {t('common.close', lang)}
          </button>
        </div>
      )}

      <main className="coloring-drawing-body">
        <div className="coloring-stage">
          <div
            ref={canvasWrapRef}
            className="canvas-wrap"
            onPointerMove={handlePointerMove}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="paint-canvas"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              style={{ touchAction: 'none' }}
            />
            {svgUrl && (
              <img
                src={svgUrl}
                alt=""
                className="line-art"
                aria-hidden="true"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              />
            )}
          </div>
        </div>
      </main>

      {/* Floating Dynamic Island: every overlay is absolute inside workspace root. */}
      <aside
        className="coloring-island"
        aria-label={t('coloring.canvas.brushesColors', lang)}
      >
        {confirmClear && (
          <div
            className="coloring-confirm-card"
            role="alertdialog"
            aria-labelledby="coloring-clear-confirm-text"
          >
            <p
              id="coloring-clear-confirm-text"
              className="coloring-confirm-text"
            >
              {t('coloring.canvas.clearAllConfirm', lang)}
            </p>
            <div className="coloring-confirm-actions">
              <button
                type="button"
                className="coloring-confirm-button"
                onClick={() => setConfirmClear(false)}
              >
                {t('coloring.canvas.clearConfirmNo', lang)}
              </button>
              <button
                type="button"
                className="coloring-confirm-button coloring-confirm-button--danger"
                onClick={() => {
                  setConfirmClear(false)
                  doClearAll()
                }}
              >
                {t('coloring.canvas.clearConfirmYes', lang)}
              </button>
            </div>
          </div>
        )}

        {trayOpen && !confirmClear && (
          <div
            className="coloring-tray"
            id="coloring-tools-tray"
            role="group"
            aria-label={t('coloring.canvas.brushesColors', lang)}
          >
            <div className="coloring-tray-controls">
              <div
                className="coloring-tool-row"
                role="group"
                aria-label={t('coloring.canvas.tool', lang)}
              >
                {(['pencil', 'brush', 'spray'] as PaintTool[]).map((toolName) => {
                  const active =
                    !bucketMode && !eraserMode && tool === toolName
                  return (
                    <button
                      key={toolName}
                      type="button"
                      className={`coloring-tool-button ${
                        active ? 'coloring-tool-button--active' : ''
                      }`}
                      aria-pressed={active}
                      onClick={() => {
                        setTool(toolName)
                        setEraserMode(false)
                        setBucketMode(false)
                      }}
                    >
                      {toolName === 'pencil'
                        ? t('coloring.canvas.pencil', lang)
                        : toolName === 'brush'
                          ? t('coloring.canvas.brush', lang)
                          : t('coloring.canvas.spray', lang)}
                    </button>
                  )
                })}

                <button
                  type="button"
                  className={`coloring-tool-button ${
                    bucketMode ? 'coloring-tool-button--active' : ''
                  }`}
                  aria-pressed={bucketMode}
                  onClick={() => {
                    setBucketMode((value) => !value)
                    setEraserMode(false)
                    setConfirmClear(false)
                  }}
                >
                  <svg
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="m19 11-8-8-8.5 8.5a2.12 2.12 0 0 0 0 3L9 19l8-8Z" />
                    <path d="m5 2 2 2" />
                    <path
                      className="coloring-bucket-drop"
                      d="M19 13c0 1.5 2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-2.5 2-4Z"
                      fill={bucketHex}
                      stroke="#20202d"
                      strokeWidth={1.5}
                    />
                  </svg>
                  <span>{t('coloring.canvas.bucketShort', lang)}</span>
                </button>
              </div>

              <div
                className="coloring-size-row"
                role="group"
                aria-label={t('coloring.canvas.size', lang)}
              >
                {(['s', 'm', 'l'] as PaintSize[]).map((sizeName) => (
                  <button
                    key={sizeName}
                    type="button"
                    className={`coloring-size-button ${
                      size === sizeName ? 'coloring-size-button--active' : ''
                    }`}
                    aria-pressed={size === sizeName}
                    disabled={bucketMode}
                    onClick={() => setSize(sizeName)}
                  >
                    {t(`coloring.canvas.size${sizeName.toUpperCase()}`, lang)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="coloring-tray-collapse"
                aria-label={t('coloring.canvas.collapseTools', lang)}
                onClick={() => setTrayOpen(false)}
              >
                <svg {...svgIconProps}>
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
                <span className="visually-hidden">
                  {t('coloring.canvas.collapseTools', lang)}
                </span>
              </button>
            </div>

            <div
              className="coloring-color-row"
              role="group"
              aria-label={t('coloring.canvas.color', lang)}
            >
              {PALETTE.map((c) => {
                const hex = `#${((1 << 24) + (c.r << 16) + (c.g << 8) + c.b)
                  .toString(16)
                  .slice(1)}`
                const isSelected =
                  color.r === c.r && color.g === c.g && color.b === c.b
                return (
                  <button
                    key={hex}
                    type="button"
                    className={`coloring-color-button ${
                      isSelected ? 'coloring-color-button--active' : ''
                    }`}
                    aria-label={hex}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setColor(c)
                      setEraserMode(false)
                    }}
                    style={{
                      background: `rgb(${c.r}, ${c.g}, ${c.b})`,
                    }}
                  />
                )
              })}
            </div>
          </div>
        )}

        <div className="coloring-island-pill">
          <button
            type="button"
            className="coloring-island-action"
            aria-label={t('common.back', lang)}
            onClick={handleBack}
          >
            <svg {...svgIconProps}>
              <path d="M15 18l-6-6 6-6" />
            </svg>
            <span className="visually-hidden">
              {t('common.back', lang)}
            </span>
          </button>

          <button
            type="button"
            className="coloring-island-action"
            aria-label={t('coloring.canvas.undo', lang)}
            disabled={!canUndo}
            onClick={doUndo}
          >
            <svg {...svgIconProps}>
              <path d="M9 14L4 9l5-5" />
              <path d="M4 9h10a6 6 0 0 1 0 12h-2" />
            </svg>
            <span className="visually-hidden">
              {t('coloring.canvas.undo', lang)}
            </span>
          </button>

          <button
            type="button"
            className={`coloring-island-action ${
              bucketMode ? 'coloring-island-action--active' : ''
            }`}
            aria-label={t('coloring.canvas.bucket', lang)}
            aria-pressed={bucketMode}
            onClick={() => {
              setBucketMode((value) => !value)
              setEraserMode(false)
              setConfirmClear(false)
            }}
          >
            <svg {...svgIconProps}>
              <path d="m19 11-8-8-8.5 8.5a2.12 2.12 0 0 0 0 3L9 19l8-8Z" />
              <path d="m5 2 2 2" />
              <path
                className="coloring-bucket-drop"
                d="M19 13c0 1.5 2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-2.5 2-4Z"
                fill={bucketHex}
                stroke="#20202d"
                strokeWidth={1.5}
              />
            </svg>
            <span className="visually-hidden">
              {t('coloring.canvas.bucket', lang)}
            </span>
          </button>

          <button
            type="button"
            className={`coloring-island-action ${
              eraserMode ? 'coloring-island-action--active' : ''
            }`}
            aria-label={t('coloring.canvas.eraser', lang)}
            aria-pressed={eraserMode}
            onClick={() => {
              setEraserMode((value) => !value)
              setBucketMode(false)
            }}
          >
            <svg {...svgIconProps}>
              <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
              <path d="M22 21H7" />
              <path d="m5 11 9 9" />
            </svg>
            <span className="visually-hidden">
              {t('coloring.canvas.eraser', lang)}
            </span>
          </button>

          <button
            type="button"
            className="coloring-island-action coloring-island-action--warn"
            aria-label={t('coloring.canvas.clearAll', lang)}
            onClick={() => {
              setTrayOpen(false)
              setConfirmClear((value) => !value)
            }}
          >
            <svg {...svgIconProps}>
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
              <path d="M10 11v5M14 11v5" />
            </svg>
            <span className="visually-hidden">
              {t('coloring.canvas.clearAll', lang)}
            </span>
          </button>

          <button
            type="button"
            className={`coloring-island-action ${
              trayOpen ? 'coloring-island-action--active' : ''
            }`}
            aria-label={t('coloring.canvas.brushesColors', lang)}
            aria-expanded={trayOpen}
            aria-controls="coloring-tools-tray"
            onClick={() => {
              setConfirmClear(false)
              setTrayOpen((value) => !value)
            }}
          >
            <svg {...svgIconProps}>
              <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.5-1 2.5-2.3 0-.8-.4-1.3-.4-2.1 0-1.2 1-2.1 2.3-2.1H18a3.5 3.5 0 0 0 3.5-3.5C21.5 6.5 17.2 3 12 3Z" />
              <circle cx="7.5" cy="10.5" r="1" fill="currentColor" />
              <circle cx="10.5" cy="7" r="1" fill="currentColor" />
              <circle cx="15" cy="7.5" r="1" fill="currentColor" />
            </svg>
            <span className="visually-hidden">
              {t('coloring.canvas.brushesColors', lang)}
            </span>
          </button>

          <button
            type="button"
            className="coloring-island-action"
            aria-label={t('coloring.canvas.saveDownload', lang)}
            onClick={downloadPng}
          >
            <svg {...svgIconProps}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            <span className="visually-hidden">
              {t('coloring.canvas.saveDownload', lang)}
            </span>
          </button>
        </div>
      </aside>
    </div>
  )
}
