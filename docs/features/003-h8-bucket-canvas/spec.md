# Spec: Geduma Kids Library — H8 Bucket Tool & Larger Canvas

Status: Implemented (automated gates green, 2026-12-30); physical-device verification pending user | Milestone: H8 | Date: 2026-12-30 | Stack: React 19 + TypeScript + Vite + React Router + pure CSS

## 1. Objective & Context

H1–H7 are shipped (80 SVGs, 10 categories × 8 drawings, forced visual-landscape drawing workspace, 16-color palette, floating Dynamic Island, draft autosave, PNG export, bilingual es/en). All automated gates are green: build, 90 tests passed (3 pre-existing skips), lint 0 errors, validate:svg 80/80.

Children coloring on a phone have four H7 usability complaints, confirmed by the user:
- **US-1 Bigger canvas:** the in-flow header (~46px), horizontal body padding, and a 76px + 12px island bottom reservation shrink the square canvas to ~260px on a 390px-tall landscape viewport. Make the header a compact floating badge in the empty side margin and shrink the island footprint so the canvas grows to ~332px (+27% linear, ~62% area) without overlapping controls.
- **US-2 Remove card `›` arrows:** decorative chevrons on category and drawing cards add clutter; remove them and their CSS while keeping card links, titles, counts and category accent/tint intact.
- **US-3 Paint bucket tool:** add a bucket button to the island pill; only when bucket mode is active does a tap call the existing `engine.fill` magic fill. With brush/pencil/spray/eraser active, a tap paints a single dab/stamp instead of filling.
- **US-4 Tools-tray close icon:** replace the chevron-down on `.coloring-tray-collapse` with a cross ✕.

Non-goals / invariants (no regressions): no gallery (0 `gallery` refs in `src/`), draft autosave (`geduma_kids_draft_v1`), PNG download via `flattenArtwork`, real-time `commitFrame()` while dragging, undo ≥20, existing `engine.fill` magic-fill algorithm, undo after fill, Clear All double confirmation, storage error banner, no zoom (`index.html` untouched), `user-select: none`, `touch-action: none` only on `.canvas-wrap`/`.paint-canvas`, pure CSS (no Tailwind), es/en typed parity, ≥44px touch targets, 80 SVGs and 1024×1024 internal canvas unchanged, no git commits. `src/apps/coloring/canvas/engine.ts` and its `PaintTool` type are **not modified**.

## 2. User Stories & Acceptance

- **US-1 Larger coloring canvas:** As a child, I get substantially more space to color while all controls remain reachable and never cover my artwork.
  - Given the drawing page When rendered Then `.coloring-drawing-header` is a `position: absolute` floating pill badge (`display: block; top: max(6px, env(safe-area-inset-top)); left: max(10px, env(safe-area-inset-left)); z-index: 5; min-height: 0; max-width: min(200px, 30vw); padding: 4px 10px; border-radius: var(--radius-pill); pointer-events: none; text-align: left`) with translucent `--paper-sheet` background, border and `--shadow-sm`, still containing `<h1 className="coloring-drawing-title">` (Gato, 13px, ellipsis) and `<p className="coloring-drawing-subtitle">` (Animales, 11px, ellipsis) stacked vertically; `.coloring-drawing` full-viewport root and `.color-drawing--rotated` 90° wrapper + `data-rotated` stay untouched.
  - Given the stage When sized Then `.coloring-drawing-body` has `padding: 0`, `.coloring-stage` has `padding: 0 0 calc(58px + env(safe-area-inset-bottom))` and `container-type: size`, and `.canvas-wrap` keeps `aspect-ratio: 1 / 1` with `width/height: min(100cqw, 100cqh)` under `@supports (width: 1cqw)` and non-cqw fallback `height: 100%; width: auto; max-width: 100%; aspect-ratio: 1 / 1` (no stale `45dvh`/`68vh`; never `45dvh` inside the rotated root where local height is `100vw`).
  - Given the collapsed island When compared with the stage bottom padding Then `.coloring-island-action` is 44×44px, pill padding `var(--space-1)` + 1px border = 54px pill height, `.coloring-island` `bottom: max(4px, env(safe-area-inset-bottom))`, so pill top is exactly 58px above local bottom and the canvas never overlaps it. Expanding the tray may overlay background/top area without shifting the canvas.
  - Expected geometry: on a 390px visual-landscape height, canvas grows from ~260px to ~332px side (+27% linear, ~62% coloring area); larger phones/tablets scale further.

- **US-2 Clean card footers:** As a child browsing categories/drawings, I see only useful information on cards (no decorative `›`).
  - Given CategoryCard / DrawingCard When rendered Then no `.category-card-arrow` or `.drawing-card-arrow` span, no `›` text, and no arrow CSS blocks exist; grep returns zero references.
  - Given a card link When tapped Then navigation still works; titles, counts, category accent/tint and ≥44px targets stay intact.

- **US-3 Paint bucket mode:** As a child, I can select the bucket and fill whole closed areas, then switch back to a brush and tap to paint a dab without accidentally filling.
  - Given the collapsed pill When viewed Then a 7th `Bote de pintura` / `Paint bucket` button (`aria-pressed="false"`, ≥44px, `.coloring-island-action--active` when active) appears in order: Back, Undo, Bucket, Eraser, Clear All, Brushes & Colors, Download PNG (≈342px pill width, fits ≥568px visual landscape width).
  - Given `bucketMode` When tapping a closed region Then `doMagicFill(x, y)` calls `engine.fill(x, y, color, mask)` (existing magic fill, mask + dilation + undo rect), commits frame, enables `canUndo` and autosaves; no stroke starts.
  - Given `bucketMode` When dragging (movement beyond the existing 25 internal-px² threshold) Then neither fill nor stroke occurs during `pointerMove` OR on `pointerUp` release (`handlePointerMove` sets `p.moved = true` when past the threshold BEFORE returning early on `bucketMode`; `handlePointerUp` bucket branch only fills when `!p.moved`).
  - Given brush/pencil/spray or eraser active (no bucket) When tapping without moving Then a single dab/stamp is painted via `beginPaint(x, y); finishStroke()` (commits, updates `canUndo`, autosaves) and `engine.fill` is not called; dragging paints normally.
  - Given mode switches Then mutual exclusion holds: bucket ON clears `eraserMode` and `confirmClear`; eraser ON clears `bucketMode`; tray tool selection clears `eraserMode` and `bucketMode`; choosing a color swatch or size leaves `bucketMode` active so multiple regions can be filled repeatedly.
  - Given es/en When rendered Then `coloring.canvas.bucket` = `'Bote de pintura'` in `src/i18n/es.ts` and `'Paint bucket'` in `src/i18n/en.ts` (`en` typed `TranslationShape`).

- **US-4 Cross icon closes tools tray:** As a child, I see a clear ✕ to close the brushes/colors tray.
  - Given the expanded tray When rendered Then `.coloring-tray-collapse` contains `<path d="M18 6 6 18M6 6l12 12" />` (cross), keeps its class, `aria-label={t('coloring.canvas.collapseTools', lang)}` and `.visually-hidden` label; existing `Ocultar herramientas` / `Hide tools` tests pass unchanged; tapping it closes the tray without losing drawing state.

## 3. Scope

Functional:
- F-1 Floating header badge + stage/island geometry + canvas-wrap fallback (US-1).
- F-2 Remove card `›` arrows and arrow CSS; add null-selector regression tests (US-2).
- F-3 `bucketMode` state, bucket pill button + icon, i18n key, pointer/mode-switch logic, TDD tests (US-3).
- F-4 Cross icon on `.coloring-tray-collapse` (US-4).
- F-5 Full gates + manual device checklist + docs status sync.

Non-functional: ≥44px targets, exact non-overlap math, es↔en parity, zero new lint warnings, 80/80 SVG validation, pure CSS, English-only artifacts.

Edge cases: orientation change mid-session (rotated local axes and safe-area insets), tap vs drag classification (`>25` internal-px movement threshold in `handlePointerMove`), `maskRef.current` null before SVG `img.onload` (`doMagicFill` returns early), eraser tap autosave (previously missing), clear-confirmation state while selecting bucket, pointer capture release on tap, jsdom canvas/Image mocking for fill tests.

## 4. Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build`
- `npm run test` — `vitest run` (104 passed / 3 pre-existing skips final H8 result; baseline was 90 passed)
- `npm run lint` — `oxlint` (0 errors, 0 new warnings)
- `npm run validate:svg` — `node scripts/validate-svg.js` (80/80 PASS)
- `grep -rni "gallery" src/` — 0 matches
- `grep -rn "touch-action: none" src --include="*.css"` — only `.canvas-wrap`, `.paint-canvas`
- `grep -rni "category-card-arrow\|drawing-card-arrow" src/` — 0 matches

## 5. Project Structure

- `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `.css`, `.test.tsx` — workspace, floating header, island pill/tray, pointer logic, tests
- `src/apps/coloring/components/CategoryCard.tsx`, `.css`, `DrawingCard.tsx`, `.css` (+ `ColoringHubPage.test.tsx`, `ColoringCategoryPage.test.tsx` for arrow assertions)
- `src/apps/coloring/canvas/engine.ts` — **unchanged** (`PaintTool`, `fill`, `beginStroke`, `endStroke`)
- `src/i18n/es.ts`, `en.ts`, `i18n.test.ts` — new `coloring.canvas.bucket` key
- `docs/features/003-h8-bucket-canvas/spec.md`, `plan.md`, `tasks.md` — this milestone

## 6. Code Style

Pure CSS with `:root` tokens (no utility frameworks), TypeScript strict, English-only identifiers/comments, ≥44px interactive targets, icon-only pill buttons with `aria-label` + `.visually-hidden` text. Example of the pointer contract:

```ts
// Bucket mode: tap fills a closed region; drag never paints or fills.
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
```

## 7. Testing Strategy

Vitest + @testing-library/react (jsdom), TDD red→green for bucket mode before implementation. Add tests for: bucket button `aria-pressed`, bucket tap → `engine.fill` (with active color, no stroke), bucket drag → no fill/stroke, default-brush tap → dab/stamp + autosave and no `engine.fill`, mode mutual exclusion (eraser, tray tools, swatch keeps bucket), null arrow selectors in card tests, floating header title/subtitle and tray `✕` path preserved. For `doMagicFill` in jsdom: stub `global.Image` so assigning `src` fires `onload` and stub canvas `getContext('2d').getImageData` for the offscreen mask in a dedicated `beforeEach`; restore all spies/mocks in `afterEach`. Keep all existing persistence, real-time-blur, PNG and error-banner tests green. Manual physical-device checklist is documented in `plan.md` §6 and is **not** self-certified by the agent.

## 8. Boundaries

- **Always do:** TDD red→green for new logic; run full gates; keep es↔en parity and ≥44px targets; verify zero arrow references.
- **Ask first:** Adding dependencies, editing `engine.ts`/SVG assets/`index.html`, removing failing tests, changing viewport/zoom rules.
- **Never do:** Product code or git commits in this spec phase; self-certify physical device checks.

## 9. Assumptions & Open Questions

Assumptions:
- [ASSUMPTION] Pill width ≈342px fits every supported visual-landscape width (≥568px); no horizontal scroll or wrapping needed.
- [ASSUMPTION] Existing magic-fill behavior (mask + dilation + undo rect + autosave) remains the intended bucket fill algorithm with no engine changes.

Open questions: None (all discovery questions answered by the user).
