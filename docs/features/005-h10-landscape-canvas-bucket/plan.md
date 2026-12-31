# Plan: H10 - Landscape 16:9 Canvas & Working Paint Bucket

Status: Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "aprobado, haz todo"); physical-device checklist in plan.md pending user verification

## Input
Approved-for-drafting spec: `docs/features/005-h10-landscape-canvas-bucket/spec.md` (Status: Draft pending user approval). This plan is execution-focused and stops at planning gate.

## Goals
1. Fix bucket root cause (`isMaskLine` alpha + edge clamp) with TDD and a real unmocked transparent-mask regression test.
2. Make bucket color/state visible (`Bote` tray button + colored droplet + correct active/disabled states).
3. Move canvas to 16:9 (`1280x720`) with centered undistorted 1:1 artwork and paintable side bands.
4. Preserve invariants and avoid H9-owned files.

## Non-goals
- No SVG content changes, no storage/flatten algorithm rewrite, no new dependencies, no git.
- No H9 file edits.
- No self-certification of manual device checks.

## Architecture / file plan

| File | Planned change |
|---|---|
| `src/apps/coloring/canvas/dimensions.ts` (new) | Export `CANVAS_WIDTH=1280`, `CANVAS_HEIGHT=720`, `ARTWORK_SIZE=720`, `ARTWORK_OFFSET_X=280`, `CANVAS_ASPECT_RATIO='16 / 9'`. |
| `src/apps/coloring/canvas/coordinates.ts` | Add optional `internalHeight = internalWidth` (6th arg). Use `internalWidth` for x and `internalHeight` for y. Keep formulas/behavior unchanged. |
| `src/apps/coloring/canvas/coordinates.test.ts` | Add 16:9 unrotated + rotated mapping tests for `1280x720`; keep existing tests unchanged. |
| `src/apps/coloring/canvas/engine.ts` | Make `isMaskLine` alpha-aware (`a < 128 => false`; dark opaque => line). Clamp `x/y` in `fill()` to bounds before `start`. Keep default `CANVAS_SIZE=1024` and stroke behavior unchanged. |
| `src/apps/coloring/canvas/engine.test.ts` | Add `transparentRingMask` (alpha 0 background, #111827 opaque ring) on 1280x720 and regression cases: fill transparent background works, side margin fillable, recolor on second tap, line tap still false, edge clamp no wrap/crash. Keep existing `ringMask` tests. |
| `src/apps/coloring/pages/ColoringDrawingPage.tsx` | Use dimension constants for engine/canvas/toInternal/mask/draft/flatten. Fix mask rasterization (offscreen 1280x720, set `img.width/height=ARTWORK_SIZE` before src, handlers before src, cancelled guard, clearRect + 5-arg centered drawImage). Draft restore: white paper fill, legacy 1024 square centered to 720 square, current 1280x720 direct. Add `bucketShort`-backed tray Bote button, tool active condition excludes bucket/eraser, sizes disabled when bucket mode, colored bucket droplet path in island+tray with `coloring-bucket-drop` class and dark stroke. |
| `src/apps/coloring/pages/ColoringDrawingPage.css` | `.canvas-wrap` aspect-ratio 16/9 and cqw/cqh min formulas; `.line-art` centered 1:1 overlay; tray width 532px; tool button fixed 72px slot; size-button disabled style; keep touch-action/overlay invariants. |
| `src/apps/coloring/pages/ColoringDrawingPage.test.tsx` | Update intentional assertions (aspect-ratio 16:9, cqw/cqh formula, line-art centered rule, flatten 1280x720, rect spy 640x360, rotated 16:9 rect, tray 4 tools incl. Bote, sizes disabled on bucket). Add real unmocked fill integration, tray bucket-state test, colored drop assertions, canvas 1280x720 attrs, mask drawImage 5-arg `(img,280,0,720,720)`, legacy draft restore centered draw. |
| `src/i18n/es.ts` | Add `bucketShort: 'Bote'` in `coloring.canvas`. |
| `src/i18n/en.ts` | Add `bucketShort: 'Bucket'` in `coloring.canvas`. |
| `docs/features/005-h10-landscape-canvas-bucket/*` | Set Status to `Implemented` only after approval + code + passing gates; preserve approval record/date. |

## Key implementation details (binding)

### Dimensions and coordinates
- `dimensions.ts`: `CANVAS_WIDTH = 1280`, `CANVAS_HEIGHT = 720`, `ARTWORK_SIZE = 720`, `ARTWORK_OFFSET_X = (CANVAS_WIDTH - ARTWORK_SIZE) / 2` (=280), `CANVAS_ASPECT_RATIO = '16 / 9'`.
- `clientToCanvasPoint(..., internalWidth = 1024, internalHeight = internalWidth)`: keep `denomX/denomY/baseX/baseY` formula; compute x with `internalWidth`, y with `internalHeight`; clamp x to `internalWidth`, y to `internalHeight`.

### Engine
- `isMaskLine`:
  ```ts
  const a = data[offset + 3]
  if (a < 128) return false
  return data[offset] < 128 && data[offset + 1] < 128 && data[offset + 2] < 128
  ```
- `fill()`: after mask-size guard, clamp `x/y` to `[0,width-1]/[0,height-1]` before `start = y * width + x`.
- Keep `CANVAS_SIZE = 1024` and `constructor(width = CANVAS_SIZE, height = CANVAS_SIZE)`.

### Mask / draft / export
- Mask effect (`[svgUrl]`): `off=1280x720`; `img.width=ARTWORK_SIZE; img.height=ARTWORK_SIZE`; set `onload/onerror` before `src`; `cancelled` guard cleanup; on load `clearRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT)` then `drawImage(img, ARTWORK_OFFSET_X, 0, ARTWORK_SIZE, ARTWORK_SIZE)` (5 args) then `maskRef.current = getImageData(0,0,CANVAS_WIDTH,CANVAS_HEIGHT)`.
- Draft restore (`[drawingId, ready, svgUrl]`): `off=1280x720`; fill white paper first; `onload` before `src`; if `img.naturalWidth===CANVAS_WIDTH && img.naturalHeight===CANVAS_HEIGHT` draw `0,0,CANVAS_WIDTH,CANVAS_HEIGHT`; else draw legacy centered `ARTWORK_OFFSET_X,0,ARTWORK_SIZE,ARTWORK_SIZE`; then `getImageData` 1280x720, `restoreLayer`, blit to visible canvas. Inner try/catch around restore; ignore decode errors.
- Download: `flattenArtwork(paint, maskRef.current, CANVAS_WIDTH, CANVAS_HEIGHT, 'image/png')`.

### Bucket UX
- New i18n key: `coloring.canvas.bucketShort` (`Bote` / `Bucket`) beside `bucket`.
- Tray tool row becomes 4 buttons: pencil, brush, spray, bucket. Bucket button uses bucket SVG icon + `<span>{t('coloring.canvas.bucketShort', lang)}</span>`; `aria-pressed={bucketMode}`; active class when bucket mode; onClick toggles bucket, clears eraser and confirmClear; does not close tray.
- Existing 3 tool buttons active/pressed: `!bucketMode && !eraserMode && tool === toolName`. Their onClick keeps clearing bucket/eraser.
- Size buttons: `disabled={bucketMode}` plus `.coloring-size-button:disabled { opacity: 0.38; cursor: default; }`; keep 44x44 slots and `aria-pressed` by selected size.
- Swatches keep current behavior (set color, clear eraser, keep bucket mode).
- Bucket droplet path (`M19 13c0 1.5 2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-2.5 2-4Z`) gets `className="coloring-bucket-drop"`, `fill={bucketHex}` (lowercase `#rrggbb` from current color), `stroke="#20202d"`, `strokeWidth={1.5}` in both island and tray bucket icons. Other bucket icon paths unchanged.

### CSS
- `.canvas-wrap`: `aspect-ratio: 16 / 9`; keep base `height:100%; width:auto; max-width:100%; touch-action:none; overflow:hidden` etc.
- `@supports (width: 1cqw) { .canvas-wrap { width: min(100cqw, calc(100cqh * 16 / 9)); height: min(100cqh, calc(100cqw * 9 / 16)); } }`
- `.line-art`: centered 1:1 overlay: `position:absolute; top:0; left:50%; height:100%; width:auto; aspect-ratio:1/1; transform:translateX(-50%); pointer-events:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;` (no full-width stretch).
- `.coloring-tray { width: 532px; max-width: calc(100% - var(--space-4)); }`
- `.coloring-tool-button { width: 72px; min-width: 72px; padding: 0 4px; }` (keeps fixed slot invariant; es/en labels fit with `white-space: nowrap`).
- Layout math (documented): tool row `4*72 + 3*4 = 300px`; sizes `3*44 + 2*4 = 140px`; collapse `44px`; row gaps `2*8 = 16px`; total `500px` <= tray content `532 - 16 padding - 2 border = 514px` (14px slack). Fits 667px-wide landscape phone.
- Add `.coloring-size-button:disabled { opacity: 0.38; cursor: default; }`.

## Risk / regression controls
- Keep `PaintEngine` constructor default 1024 so untouched engine tests pass.
- Keep existing `ringMask` (opaque white background) tests unchanged; add transparent-mask tests as the regression guard.
- Existing page tests that mock `fill` remain for UI wiring; add one real unmocked fill flow.
- Update only intentional test assertions (listed in tasks) for 16:9 migration.
- Do not touch `flattenArtwork` implementation; it already supports arbitrary dimensions.

## Gates (code phase, after approval)
- `npm run build` PASS.
- `npm run test` PASS. 0 failed. Same 3 pre-existing `it.skipIf` skips in `storage.test.ts` remain exactly 3 skipped. All new H10 tests pass (do not hardcode total; depends on H9 landing count).
- `npm run lint` 0 errors, <=6 pre-existing warnings, 0 new warnings.
- `npm run validate:svg` 80/80 PASS.
- Invariant checks:
  - `src/apps/coloring/canvas/engine.ts` contains alpha-aware mask check (`data[offset + 3]` / `a < 128`).
  - `src/apps/coloring/pages/ColoringDrawingPage.tsx` has no hardcoded `1024` canvas-dimension literal for canvas/mask/draft/flatten/toInternal (prefer zero `1024` literals).
  - `ColoringDrawingPage.css` keeps exactly 1 `position: fixed` total? (none added; verify count remains 0 fixed / only absolute overlays in file) and has 0 `45dvh`, 0 `68vh`, 0 `gallery`, 0 `›`.
  - `touch-action: none` appears only on `.canvas-wrap` and `.paint-canvas`.
  - Island pill still renders 7 actions in same order.

## Manual physical-device checklist (pending user, never self-certified)
1. iPhone/iPad landscape (Safari & Chrome) and portrait held (forced rotated landscape): canvas is wide 16:9 (no small centered square/dead margins), no black line-art distortion (cat round, not fat; `.line-art` 1:1 centered), island never covers canvas, header badge never overlaps drawing or island.
2. Tap inside cat body/ear with bucket: fills only that region with selected color; outlines stay crisp black on top (no white halo). Tap outer white background/side band: fills connected outer background without leaking into closed interior shapes.
3. Change color (tray swatch and tray Bote flow): bucket drop icon changes color immediately, Bote shows active (not Pincel), tap same/another region fills with NEW color (recolors previous fill too); Undo reverts fill.
4. Bucket ON: sizes S/M/L visibly dimmed and unclickable; switch to Spray/Pincel turns bucket off and re-enables sizes; brush tap paints dab, drag paints; eraser tap erases + autosaves.
5. Reopen a drawing with pre-H10 1024x1024 draft: previous coloring appears centered under line art without stretching/crash; side bands start white. Download PNG produces a `1280x720` wide PNG with white background, centered outlines, and painted side backgrounds.

## Rollback / safety
- Revert only H10-owned files listed above. No data migration: legacy drafts remain loadable via centered-restore path; new drafts save as 1280x720. No schema/storage key change.