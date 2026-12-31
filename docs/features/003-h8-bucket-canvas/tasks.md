# Tasks: Geduma Kids Library — H8 Bucket Tool & Larger Canvas

Status: Implemented — automated gates green (2026-12-30); physical-device checklist in plan.md §6 pending user verification | Order: T8.1 ∥ T8.2 ∥ T8.3 ∥ T8.4 → T8.5 (T8.3 TDD red→green)

## Task T8.1: Larger canvas — floating header badge, island footprint & fallback
Description: Move `.coloring-drawing-header` out of normal flow into a compact absolute pill badge in the top-left side margin; remove body horizontal padding; reduce stage bottom padding to exact island clearance (58px + safe-area); reduce `.coloring-island-action` to 44×44px and `.coloring-island` bottom to `max(4px, env(safe-area-inset-bottom))`; replace `.canvas-wrap` non-cqw `45dvh` fallback with `height: 100%; width: auto; max-width: 100%; aspect-ratio: 1 / 1`.
Acceptance:
- [x] Header badge keeps `Gato` (`h1`, 13px ellipsis) and `Animales` (`p`, 11px ellipsis) stacked (`display: block`, `text-align: left`, `max-width: min(200px, 30vw)`), `z-index: 5`, `pointer-events: none`, translucent `--paper-sheet`, border and `--shadow-sm`.
- [x] `.coloring-drawing` full-viewport root and `.color-drawing--rotated` wrapper + `data-rotated` unchanged; `.coloring-stage` keeps `container-type: size`; `.canvas-wrap` keeps `min(100cqw, 100cqh)` and `touch-action: none`.
- [x] Pill math: 44 + 2×4 + 2×1 = 54px + 4px offset = 58px = stage bottom padding (plus safe-area); zero `45dvh`/`68vh` left.
Verification:
- [x] `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
- [x] `grep -rn "45dvh\|68vh" src/apps/coloring/pages/ColoringDrawingPage.css` → 0 matches
- [x] `npm run build`
Dependencies: None
Files likely touched: `src/apps/coloring/pages/ColoringDrawingPage.css`, `.test.tsx`
Estimated scope: S

## Task T8.2: Remove `›` arrows from category and drawing cards [P]
Description: Delete the arrow spans from `CategoryCard.tsx` and `DrawingCard.tsx`, delete `.category-card-arrow` and `.drawing-card-arrow` CSS blocks, and tidy `.category-card-footer` layout now that the arrow is gone; keep category accent/tint, titles, counts and ≥44px card targets.
Acceptance:
- [x] `grep -rni "category-card-arrow\|drawing-card-arrow\|›" src/` → 0 matches.
- [x] Tests assert `[class*="-arrow"]` selectors are null (keeping zero literal arrow-class references in `src/`) and card link clicks still navigate.
Verification:
- [x] `npm run test -- src/apps/coloring/pages/ColoringHubPage.test.tsx src/apps/coloring/pages/ColoringCategoryPage.test.tsx`
- [x] `npm run build`
Dependencies: None (parallel with T8.1)
Files likely touched: `src/apps/coloring/components/CategoryCard.tsx`, `.css`, `DrawingCard.tsx`, `.css`, `src/apps/coloring/pages/ColoringHubPage.test.tsx`, `ColoringCategoryPage.test.tsx`
Estimated scope: S

## Task T8.3: Paint bucket mode — TDD tests, UI, i18n & pointer logic
Description: Write failing tests first for bucket button, bucket fill-on-tap, no stroke/fill on bucket drag, default-brush tap dab without fill, and mode mutual exclusion (with jsdom `Image` `onload` + `getImageData` masking stub restored in `afterEach`). Then add `bucketMode` state, bucket pill button (tilted bucket + drip icon, `aria-pressed`, active modifier), `coloring.canvas.bucket` in `es.ts`/`en.ts`, mode-switch mutual exclusion, `handlePointerMove` early return in bucket mode, and three-way `handlePointerUp` branch (finishStroke → doMagicFill → beginPaint + finishStroke).
Acceptance:
- [x] `engine.ts` and `PaintTool` untouched; `doMagicFill` still uses existing `engine.fill` with active color and enables undo + autosave.
- [x] Bucket tap calls `engine.fill` and starts no stroke; bucket drag does neither during move nor on pointer release (`p.moved` tracked before bucket early-return; `!p.moved` guard on bucket fill); brush/eraser tap paints a stamp with `canUndo` and autosave and does not call `engine.fill`.
- [x] Bucket ON clears eraser and confirmClear; eraser ON and tray tool selection clear bucket; color swatch/size selection keeps bucket ON.
- [x] Pill has 7 actions (≈342px), all ≥44px; `aria-pressed` reflects `bucketMode`; es/en typed parity green.
Verification:
- [x] Red tests first, then `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
- [x] `npm run build && npm run lint`
Dependencies: None (parallel with T8.1 / T8.2)
Files likely touched: `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `.test.tsx`, `src/i18n/es.ts`, `src/i18n/en.ts`
Estimated scope: M

## Task T8.4: Replace tools-tray collapse chevron with cross ✕ [P]
Description: In `.coloring-tray-collapse`, replace `<path d="m6 9 6 6 6-6" />` with `<path d="M18 6 6 18M6 6l12 12" />` using existing `svgIconProps`; keep class, `aria-label` and `.visually-hidden` label unchanged.
Acceptance:
- [x] Existing `Ocultar herramientas` and `Hide tools` tests pass unchanged; clicking the button still closes the tray without altering paint/undo/draft.
Verification:
- [x] `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
Dependencies: None (parallel with T8.1–T8.3)
Files likely touched: `src/apps/coloring/pages/ColoringDrawingPage.tsx`
Estimated scope: S

## Task T8.5: Full H8 verification gates + docs status sync
Description: Run all automated gates and greps from `plan.md` §5; document the manual physical-device checklist from `plan.md` §6 for user verification (agent must not self-certify); check `README.md`/`CHANGELOG.md` for stale facts and update only if needed; mark `Status: Approved` + date in `plan.md` only after explicit user approval of this plan.
Acceptance:
- [x] `npm run build`, `npm run test` (≥90 passed, same 3 pre-existing skips), `npm run lint` (0 errors, 0 new warnings), `npm run validate:svg` (80/80) all green.
- [x] Grep gates: 0 `gallery`, 0 arrow refs, `touch-action: none` only on `.canvas-wrap`/`.paint-canvas`, 0 `45dvh`/`68vh`.
- [x] Manual device checklist documented in `plan.md` §6 and marked pending user verification (not self-certified).
Verification:
- [x] All commands in `plan.md` §5
- [x] Read-through of `docs/features/003-h8-bucket-canvas/` for status consistency
Dependencies: T8.1, T8.2, T8.3, T8.4
Files likely touched: `README.md` or `CHANGELOG.md` only if needed, `docs/features/003-h8-bucket-canvas/spec.md`, `plan.md`, `tasks.md`
Estimated scope: S
