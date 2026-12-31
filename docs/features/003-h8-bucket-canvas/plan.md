# Plan: Geduma Kids Library — H8 Bucket Tool & Larger Canvas

Status: Implemented — automated gates green (2026-12-30) | Approval: Approved (2026-12-30, user: "apruebo, ejecuta todo") | Physical-device checklist in §6 pending user verification (not self-certified) | Date: 2026-12-30

## 1. Capability Map / Build Order (T8.1–T8.5)

| Module | Task IDs | Depends on |
|---|---|---|
| canvas-size + floating header | T8.1 | — |
| card-arrow removal | T8.2 (parallel with T8.1) | — |
| bucket mode + i18n + pointer logic | T8.3 | — |
| tray collapse cross icon | T8.4 | — |
| full gates + docs sync | T8.5 | T8.1–T8.4 |

Order: T8.1 ∥ T8.2 ∥ T8.3 ∥ T8.4 → T8.5. T8.3 follows TDD red→green internally; no task touches `engine.ts`.

## 2. Key Technical Decisions

1. **Header out of flow (T8.1).** `.coloring-drawing-header`: `position: absolute; top: max(6px, env(safe-area-inset-top)); left: max(10px, env(safe-area-inset-left)); z-index: 5; display: block; min-height: 0; max-width: min(200px, 30vw); padding: 4px 10px; border-radius: var(--radius-pill); pointer-events: none; text-align: left;` with translucent `--paper-sheet` (`color-mix(in oklch, var(--paper-sheet) 88%, transparent)`), 1px `var(--color-border)` border and `--shadow-sm` (overrides current `display: flex; flex-direction: row` and centered text so `h1` + `p` stack compactly). Set `.coloring-drawing-heading { text-align: left; }`, `.coloring-drawing-title` `13px` with single-line ellipsis (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`), `.coloring-drawing-subtitle` `11px` with single-line ellipsis. Keep `<h1 className="coloring-drawing-title">` and `<p className="coloring-drawing-subtitle">` (test asserts `Gato` / `Animales`). Centered square canvas leaves wide empty landscape side margins, so the badge sits outside the canvas and steals zero vertical layout height. Keep `.coloring-drawing` full-viewport root and `.color-drawing--rotated` 90° wrapper + `data-rotated` untouched.
2. **Exact island non-overlap math (T8.1).** `.coloring-island-action` 48×48 → 44×44px (still ≥44px touch target); `.coloring-island-pill` padding `var(--space-1)` (4px) + 1px border → pill height `44 + 2*4 + 2*1 = 54px`; `.coloring-island` `bottom: max(4px, env(safe-area-inset-bottom))` → pill top is `54 + 4 = 58px` above local bottom. `.coloring-stage` `padding: 0 0 calc(58px + env(safe-area-inset-bottom))` (no top padding), `.coloring-drawing-body` `padding: 0`. Tray opening overlays background/top area without moving the canvas.
3. **Canvas sizing (T8.1).** `.coloring-stage` keeps `container-type: size`; `.canvas-wrap` keeps `aspect-ratio: 1 / 1` and `@supports (width: 1cqw)` `width/height: min(100cqw, 100cqh)`. Non-cqw fallback: `height: 100%; width: auto; max-width: 100%; aspect-ratio: 1 / 1`. Do **not** use `45dvh` fallback: inside `.color-drawing--rotated` local height is `100vw`, not `100dvh`. Verify no stale `45dvh`/`68vh` remains. Expected: 390px visual landscape height → ~260px → ~332px canvas side (+27% linear, ~62% area); 1024×1024 internal canvas and 80 SVGs unchanged.
4. **Card arrow removal (T8.2).** Delete `<span className="category-card-arrow" aria-hidden="true">›</span>` (`CategoryCard.tsx` ~54–56) and `.category-card-arrow` CSS block (`CategoryCard.css` ~111); simplify `.category-card-footer` `justify-content: space-between` if it only separated title/count from the arrow (keep title + count tidy, accent/tint intact). Delete `<span className="drawing-card-arrow" aria-hidden="true">›</span>` (`DrawingCard.tsx` ~50–52) and `.drawing-card-arrow` CSS block (`DrawingCard.css` ~93). Add/keep tests asserting both selectors are null, no stray `›` in cards, and card links still navigate. Grep zero references.
5. **Bucket mode, no engine changes (T8.3).** UI owns `const [bucketMode, setBucketMode] = useState(false)` alongside `eraserMode`; `PaintTool` and `engine.ts` stay unchanged. `doMagicFill(x, y)` already calls `engine.fill` with `maskRef.current`, `commitFrame`, `setCanUndo`, `autosave`.
   - Bucket pill button (insert after Undo, order: Back, Undo, Bucket, Eraser, Clear All, Brushes & Colors, Download PNG → ≈342px): `aria-label={t('coloring.canvas.bucket', lang)}`, `aria-pressed={bucketMode}`, `.coloring-island-action--active` when active, inline tilted-bucket + drip SVG via `svgIconProps` (`stroke: currentColor`).
   - Mode setters: bucket `onClick` → `setBucketMode(v => !v); setEraserMode(false); setConfirmClear(false)`; eraser `onClick` → toggle `eraserMode`, and when turning ON (`!eraserMode`) `setBucketMode(false)`; tray tool buttons → `setTool(name); setEraserMode(false); setBucketMode(false)`; swatch `onClick` → `setColor(c); setEraserMode(false)` **without** clearing `bucketMode`; size buttons leave `bucketMode` unchanged.
   - `handlePointerMove`: after `if (p.activeId !== e.pointerId) return`, compute `{ x, y } = toInternal(...)` and `dx`/`dy`; inside `if (dx * dx + dy * dy > 25)` set `p.moved = true` FIRST, then `if (bucketMode) return`, else `beginPaint` if needed + `addPaintPoint` + `commitFrame()` (so drag distance is tracked in bucket mode without painting). Keep `bucketMode` in deps.
   - `handlePointerUp`: (1) if `engineRef.current.isDrawing()` → `finishStroke()`; (2) else if `bucketMode` → `if (!p.moved) { const { x, y } = toInternal(...); doMagicFill(x, y) }` (tap fills; drag release does NOTHING); (3) else → `const { x, y } = toInternal(...); beginPaint(x, y); finishStroke()` (`beginPaint` branches on `eraserMode`; `finishStroke` commits frame, updates `canUndo`, autosaves — also fixes the old eraser-tap branch that forgot `autosave()`). Deps: `[toInternal, bucketMode, finishStroke, doMagicFill, beginPaint]`.
   - i18n: add `coloring.canvas.bucket` = `'Bote de pintura'` (`es.ts`) and `'Paint bucket'` (`en.ts`, typed `TranslationShape`).
   - TDD tests (red first) in `ColoringDrawingPage.test.tsx`: collapsed pill has bucket button with `aria-pressed="false"`; bucket tap calls `engine.fill` with active color and starts no stroke; bucket drag neither fills nor paints; default-brush tap paints a dab (`canUndo`/autosave, no `engine.fill`); mutual exclusion with eraser, tray tool, swatch. **jsdom detail:** `doMagicFill` returns early when `maskRef.current` is null (set on `img.onload`). Stub `global.Image` so setting `src` triggers `onload`, stub canvas `getContext('2d').getImageData` for the offscreen mask in a dedicated `beforeEach`, spy `vi.spyOn(PaintEngine.prototype, 'fill')`, and restore all mocks in `afterEach`.
6. **Tray collapse cross (T8.4).** Replace `<path d="m6 9 6 6 6-6" />` in `.coloring-tray-collapse` with `<path d="M18 6 6 18M6 6l12 12" />` using existing `svgIconProps`. Keep class, `aria-label={t('coloring.canvas.collapseTools', lang)}` and `.visually-hidden` label unchanged so existing `Ocultar herramientas` / `Hide tools` tests pass unchanged.

Alternatives considered (rejected): adding a `bucket` member to `PaintTool` and rewriting the engine (violates invariant); fill-on-any-tap (causes accidental fills when brushing); shrinking controls below 44px (violates accessibility); `45dvh` fallback inside rotated root (wrong local axis).

## 3. Exact Files in Scope

Modified:
- `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `.css`, `.test.tsx`
- `src/apps/coloring/components/CategoryCard.tsx`, `.css`, `DrawingCard.tsx`, `.css`
- `src/apps/coloring/pages/ColoringHubPage.test.tsx`, `ColoringCategoryPage.test.tsx` (if arrow regression tests live there)
- `src/i18n/es.ts`, `src/i18n/en.ts`
- `README.md` / `CHANGELOG.md` only if docs-sync finds stale facts (T8.5)

Unchanged: `src/apps/coloring/canvas/engine.ts`, `src/apps/coloring/canvas/palette.ts`, `src/apps/coloring/canvas/coordinates.ts`, `src/storage.ts`, `index.html`, all 80 SVGs, `src/index.css` (unless a token is strictly needed — prefer existing `--paper-sheet`/`--shadow-sm`).

## 4. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Canvas overlaps island pill or header badge on short landscape screens | Exact 58px bottom clearance math; header absolute in side margin; visual check on phone/tablet in plan §6 |
| `45dvh` fallback breaks rotated layout | Use `height: 100%; width: auto; max-width: 100%; aspect-ratio: 1/1` fallback; grep no `45dvh`/`68vh` |
| Bucket and brush/eraser taps conflict | Mutual-exclusion setters; `handlePointerMove` early return in bucket mode; `handlePointerUp` branches on `bucketMode`; TDD coverage |
| `doMagicFill` no-ops in jsdom because mask is null | Stub `Image` `onload` + `getImageData` in test `beforeEach`, restore in `afterEach` |
| i18n typed parity breaks | Add key to both `es.ts` and `en.ts`; `tsc -b` via `npm run build` |
| Accidental removal of card navigation/accent | Target only arrow spans/CSS; keep card links, titles, counts, accent/tint; null-selector + navigation tests |

## 5. Verification Gates

Automated (all must pass):
- `npm run build`
- `npm run test` (≥90 passed, same 3 pre-existing skips; new bucket/arrow/icon tests green)
- `npm run lint` (0 errors, 0 new warnings)
- `npm run validate:svg` (80/80)
- `grep -rni "gallery" src/` → 0 matches
- `grep -rn "touch-action: none" src --include="*.css"` → only `.canvas-wrap`, `.paint-canvas`
- `grep -rni "category-card-arrow\|drawing-card-arrow" src/` → 0 matches
- `grep -rn "45dvh\|68vh" src/apps/coloring/pages/ColoringDrawingPage.css` → 0 matches

## 6. Manual Checklist (user to verify on physical phone/tablet/desktop; agent must not self-certify)

1. Canvas is visibly larger, square, undistorted, with no overlap with the bottom island pill; header badge does not cover the artwork; works in both portrait-held (rotated) and landscape-held (unrotated) orientations.
2. Bucket button fills a whole closed region; Deshacer/Undo reverts the fill; picking another swatch keeps bucket active for multiple fills.
3. Brush/pencil/spray tap paints a single dab without filling; drag paints normally; activating eraser or a tray tool turns bucket off; activating bucket turns eraser off.
4. No `›` arrows on category or drawing cards; titles/counts/category tints still look tidy; card taps still navigate.
5. ✕ closes the brushes/colors tray without losing the drawing; clear-all confirmation, PNG download and draft autosave still work.
