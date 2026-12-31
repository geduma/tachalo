# Tasks — Geduma Kids Library H6 Adjustments

Status: Completed | Milestone: H6 | Order: by dependency. User approval: 2026-12-29 ("apruebo el plan, ejecuta todo").

## T6.1 Real-time stroke (US-1)
- [x] `handlePointerMove` calls `commitFrame()` after `addPaintPoint`
- [x] Stroke visible while dragging, continuous, no gaps; finishStroke still commits + autosaves
- Verification: `npm run test` (dirty-rect blit regression test + full suite green); manual drag test on phone

## T6.2 Disable zoom (US-7)
- [x] `index.html` viewport: `maximum-scale=1.0, user-scalable=no` (plus `viewport-fit=cover` if needed)
- [x] `touch-action: none` on canvas/app surfaces; double-tap zoom blocked
- Verification: `npm run build`; non-passive touchmove test on canvas container; manual pinch/double-tap on phone

## T6.3 Disable text/element selection (US-5)
- [x] Global `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none` on root/buttons/cards/canvas
- [x] Manual: no text/element selection on phone or tablet
- Verification: `npm run build`; manual selection attempt

## T6.4 Remove gallery, keep PNG download (US-9)
- [x] Delete `GalleryPage.tsx`, `GalleryPage.css`, `GalleryPage.test.tsx`
- [x] Remove `/coloring/gallery` route from `coloring.tsx`
- [x] Remove gallery store + `SavedArtwork` + `GALLERY_STORAGE_KEY` from `storage.ts` (keep draft + `flattenArtwork`)
- [x] Remove `saveToGallery` usage + gallery button from `ColoringDrawingPage.tsx` (Back no longer saves to gallery; draft autosave stays)
- [x] Remove `coloring.gallery.*` + `coloring.canvas.gallery` i18n keys (es + en)
- [x] Update `storage.test.ts`, `ColoringDrawingPage.test.tsx` (gallery tests removed, draft tests kept)
- Verification: `npm run test`; grep zero gallery feature references; PNG download works; draft survives reload

## T6.5 Card previews (US-8)
- [x] Drawing cards render the drawing's own SVG as preview (fixed-size box, lazy)
- [x] Category cards render a preview (first drawing SVG or category icon + preview)
- [x] No layout shift; previews load lazily
- Verification: `npm run build`; `npm run test`; manual check on phone

## T6.6 Compact cards (US-4)
- [x] Remove fixed card heights (`--size-card-height` 300px) from Hub/category/drawing cards; content-sized
- [x] 2-column grid preserved; touch targets ≥44px; es↔en sizes unchanged
- Verification: `npm run build`; manual mobile + desktop

## T6.7 Full-screen canvas (US-2)
- [x] `.canvas-wrap` drops max-width 640px / max-height 60vh centering; fills available space
- [x] aspect-ratio 1:1 kept; no distortion on rotate/resize
- Verification: `npm run build`; manual mobile + desktop + rotate

## T6.8 Desktop layout (US-6)
- [x] Desktop breakpoint: side menu, appropriately sized canvas, mouse hover/focus states
- [x] Portrait mobile bottom bar unchanged (compact 3x2 touch grid)
- Verification: `npm run build`; manual desktop + mobile

## T6.9 Visual redesign (US-3)
- [x] Full redesign with extended OKLCH tokens, hierarchy, spacing, shapes, buttons ≥44px, feedback, empty states, confirmations, popover (pure CSS, Apple HIG foundation, distinctive)
- [x] es↔en sizes unchanged; existing H1–H5 tests green
- Verification: `npm run build`; `npm run test`; design review

## T6.10 Verification gate + docs sync
- [x] `npm run build` + `npm run test` + `npm run lint` + `npm run validate:svg` all green
- [x] Mark spec/plan/tasks Status + date
- Verification: 2026-12-29 — build PASS, 9 test files / 63 passed / 3 skipped, lint 0 errors (7 warnings), validate:svg 80/80 PASS

## H6 Summary (2026-12-29)
Modules implemented in dependency order: canvas-realtime → no-zoom-no-select → gallery-removal → card-previews → cards-minimal → canvas-fullscreen → desktop-layout → visual-redesign → verification.
