# Spec: Free-Draw Category (Blank Canvas)

Status: Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "apruebo, ejecuta todo"); manual device check pending user verification | Milestone: H11 (Free-draw category) | Date: 2026-12-31

## 1. Objective & Context

The coloring app currently has 10 line-art categories x 8 SVG drawings = 80 drawings, with no blank-canvas option. The user requested: "agregar una categoria para dibujo libre" and explicitly approved the lightweight plan ("apruebo, ejecuta todo").

Goal: add an 11th category **Dibujo libre / Free draw** (`free-draw`, icon `✏️`) with **1 openable item** **Lienzo en blanco / Blank canvas** (`free-draw-blank`) that opens the existing 16:9 canvas workspace (`1280x720`) with **no SVG line-art overlay**, full tools (pencil/brush/spray, bucket, eraser, sizes, colors, undo, Clear All, PNG download) and draft persistence.

## 2. User Stories & Acceptance

- **US-1 — Discoverable category and card**
  - `CATEGORIES` contains 11 categories (the existing 10 unchanged with 8 drawings each, plus `free-draw` with 1 drawing).
  - Coloring Hub renders 11 category cards; `free-draw` card links to `/coloring/free-draw`, shows title `Dibujo libre` (es) / `Free draw` (en), count `1 dibujo` / `1 items` per existing `coloring.card.items` label, and a clean paper/icon placeholder (no broken `<img>`).
  - `/coloring/free-draw` renders 1 enabled drawing card (`Lienzo en blanco` / `Blank canvas`) linking to `/coloring/free-draw/free-draw-blank`. It is NOT `.drawing-card--disabled` and shows no `comingSoon` badge.
- **US-2 — Blank canvas workspace without SVG**
  - Opening `free-draw-blank` renders the workspace (`canvas.paint-canvas` at `1280x720`), title/subtitle, island and tray, and **no `.line-art` `<img>`** in the DOM.
  - Bucket fill works on the blank sheet: `maskRef.current` is an all-transparent `ImageData` (`1280x720`, alpha 0 everywhere), so `isMaskLine` is false everywhere and bucket taps fill freely (including re-coloring).
  - Brush/pencil/spray/eraser, undo, Clear All, autosave (`saveDraft` keyed by `free-draw-blank`), draft restore on reopen, and PNG download (`flattenArtwork` at `1280x720`) all work identically to SVG drawings.
- **US-3 — i18n and catalog contract**
  - `coloring.categories.freeDraw.title` = `'Dibujo libre'` / `'Free draw'`; `coloring.drawings.freeDraw.blank` = `'Lienzo en blanco'` / `'Blank canvas'` in `es.ts` and `en.ts` (`TranslationShape` parity passes).
  - `SVG_BY_ID` still contains exactly the 80 SVG URLs; `getDrawingSvgUrl('free-draw-blank')` and `getCategoryPreviewUrl('free-draw')` return `undefined`. `isDrawingReady('free-draw-blank')` is `true`.

## 3. Non-Goals / Invariants

- Do NOT create a new SVG file or modify any of the 80 existing SVGs (`validate:svg` stays 80/80).
- Do NOT modify `engine.ts`, `storage.ts`, `coordinates.ts`, `dimensions.ts`, `ColoringDrawingPage.css`, H9 logo/favicon files, `index.html`, `package.json`, or dependencies.
- No git operations. All code, comments, tests, and docs in English. No `gallery` refs, no `45dvh`/`68vh`, no new `touch-action: none`, 44px targets preserved.
