# Tasks: Geduma Kids Library — H7 Drawing UX & Floating Island

Status: Implemented — automated gates green (2026-12-29); manual physical-device checks pending user verification (not self-certified) | Plan approval: Approved (2026-12-29, user: "apruebo el plan, ejecutalo.") | Order: T7.1 → T7.2 / T7.3 / T7.4 → T7.5 → T7.6 / T7.7 → T7.8 → T7.9 → T7.10

## Task T7.1: Restore drawing-page CSS import + regression guard and test harness
Description: Fix Bug 1 by adding the missing `import './ColoringDrawingPage.css'` to `ColoringDrawingPage.tsx`. Add a TDD regression test reading the component source via `node:fs` `readFileSync(new URL('./ColoringDrawingPage.tsx', import.meta.url), 'utf8')` and asserting the CSS import. Check `src/setupTests.ts` for `window.matchMedia`; add a mock with `matches: false` and `addEventListener`/`removeEventListener` if absent so orientation-dependent tests run in jsdom.
Acceptance:
- [x] Red test first: source-import guard fails before the fix, passes after.
- [x] `ColoringDrawingPage.tsx` imports `./ColoringDrawingPage.css`.
- [x] `window.matchMedia` is available in jsdom and overridable per test.
Verification:
- [x] `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
- [x] `npm run build`
Completion notes: Guard resolves the file path with `fileURLToPath(new NodeURL('./ColoringDrawingPage.tsx', import.meta.url))` (`node:url`) because Vite rewrites `new URL('./...', import.meta.url)` into an asset URL and jsdom's `URL` is not Node's `URL`; verified RED before adding the import and GREEN after. `src/setupTests.ts` installs a `matchMedia` stub (`matches: false`, listener registry) and resets it in global `afterEach`.
Dependencies: None
Files likely touched: `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/pages/ColoringDrawingPage.test.tsx`, `src/setupTests.ts`
Estimated scope: S

## Task T7.2: Fix touch scrolling across all list pages
Description: Fix Bug 3 by replacing blocking `touch-action: none` with `pan-x pan-y` on buttons, links, selects, labels, `[role='button']`, cards and scrollable containers; use `manipulation` or `pan-x pan-y` on floating island controls. Keep `touch-action: none` only on `.canvas-wrap` and `.paint-canvas`, and keep the non-passive `touchmove` `preventDefault` listener solely on `.canvas-wrap`. Grep all `touch-action` and `overflow` declarations to confirm no list page clips scroll (`height: 100vh` + `overflow: hidden`).
Acceptance:
- [x] `touch-action: none` remains only on ink surfaces; pinch/double-tap zoom and text selection stay disabled.
- [x] Every card/button/link/select in Hub, Coloring Hub and Category allows single-finger panning.
Verification:
- [x] `grep -rn "touch-action\|overflow" src --include="*.css"`
- [x] `npm run test && npm run lint`
Completion notes: CSS audit shows `touch-action: none` declarations only on `.canvas-wrap` and `.paint-canvas` (`ColoringDrawingPage.css`), `pan-x pan-y` on every other interactive/scroll surface, and `overflow: hidden` + `height: 100vh`/`100dvh` only on the drawing workspace root (never on `.hub`, `.coloring-hub` or `.coloring-category`, which keep `min-height: 100vh` and natural document scroll). `index.html` viewport meta (`maximum-scale=1.0, user-scalable=no`) and `user-select: none` / `-webkit-touch-callout: none` are preserved. Non-passive `touchmove` `preventDefault` listener is registered only on `.canvas-wrap` (unit-tested). Real finger-swipe feel is part of the physical checklist in T7.9.
Dependencies: T7.1
Files likely touched: `src/index.css`, `src/components/Hub.css`, `src/apps/coloring/components/CategoryCard.css`, `src/apps/coloring/components/DrawingCard.css`, `src/apps/coloring/pages/ColoringHubPage.css`, `src/apps/coloring/pages/ColoringDrawingPage.css`
Estimated scope: M

## Task T7.3: Harmonious app palette, per-category accents and 16-color paint palette
Description: Introduce a bright, kid-friendly theme token set in `src/index.css` (backgrounds, surfaces, buttons, accents, WCAG AA text, ≥44px targets) plus a distinct accent/tint per coloring category applied to card chrome (icon chip, arrow, tint) while preview sheets stay white. Extract `PALETTE` into `src/apps/coloring/canvas/palette.ts` with 16 curated `PaintColor` colors (reds, oranges, yellows, greens, blues, purples, pink, brown, peach/skin tone, gray, black), keeping red as the default.
Acceptance:
- [x] `palette.ts` exports exactly 16 distinct `PaintColor` entries including black, brown, peach and gray; unit test asserts size and key hues.
- [x] All 10 categories have a distinct `--cat-*` accent/tint token; previews remain white.
- [x] Text/accent pairs meet WCAG AA contrast; no component below 44px.
Verification:
- [x] `npm run test -- src/apps/coloring/canvas/palette.test.ts`
- [x] `npm run build`
Completion notes: `src/index.css` uses warm OKLCH `--paper` / white `--paper-sheet`, `--graphite` text (~16:1 on white), `--crayon-vermilion` accent (5.39:1 on white), and 10 `--cat-<slug>-accent` / `--cat-<slug>-tint` pairs (all verified ≥4.8:1 contrast programmatically) mapped via `[data-category='<slug>']` to `--category-accent` / `--category-tint`. `data-category` is set on `CategoryCard` and `ColoringCategoryPage` root, so `catalog.ts` needed no change. Preview backgrounds use `var(--paper-sheet)`. Island buttons/swatches/sizes are 44–48px fixed slots.
Dependencies: T7.1
Files likely touched: `src/index.css`, `src/apps/coloring/canvas/palette.ts` (new), `src/apps/coloring/canvas/palette.test.ts` (new), `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/components/CategoryCard.tsx`, `src/apps/coloring/components/CategoryCard.css`, `src/apps/coloring/components/DrawingCard.css`, `src/apps/coloring/data/catalog.ts`
Estimated scope: M

## Task T7.4: Pure coordinate mapping helper + corner/center tests
Description: Write failing tests first for `clientToCanvasPoint(clientX, clientY, rect, rotated, internalSize = 1024)` in `src/apps/coloring/canvas/coordinates.ts`, covering all 4 corners and center in both unrotated and clockwise-90°-rotated modes plus boundary clamping. Implement the pure helper using `lx = clientY - (rect.top + rect.height/2)`, `ly = -(clientX - (rect.left + rect.width/2))`, `x = (lx + rect.height/2) * N / rect.height`, `y = (ly + rect.width/2) * N / rect.width` when rotated.
Acceptance:
- [x] Unrotated 512×512 rect at (0,0) with N=1024: TL→(0,0), TR→(1024,0), BR→(1024,1024), BL→(0,1024), center→(512,512).
- [x] Rotated same rect: TL→(0,1024), TR→(0,0), BR→(1024,0), BL→(1024,1024), center→(512,512).
- [x] Out-of-range inputs clamp to `[0, internalSize]`.
Verification:
- [x] `npm run test -- src/apps/coloring/canvas/coordinates.test.ts`
Completion notes: 5 unit tests written and verified RED (module missing) then GREEN after implementation; handles non-finite input and degenerate rect sizes safely.
Dependencies: T7.1
Files likely touched: `src/apps/coloring/canvas/coordinates.ts` (new), `src/apps/coloring/canvas/coordinates.test.ts` (new)
Estimated scope: S

## Task T7.5: Forced visual-landscape workspace + rotated pointer wiring
Description: Render the entire drawing workspace inside a rotated wrapper when `matchMedia('(orientation: portrait)').matches` (`width: 100dvh; height: 100vw; transform-origin: 0 0; transform: translateX(100vw) rotate(90deg); position: fixed; top: 0; left: 0`), unrotated full-viewport otherwise. Set body `overflow: hidden` while mounted and restore on unmount. Size `.coloring-stage` with `container-type: size` and `.canvas-wrap` with `aspect-ratio: 1/1; width/height: min(100cqw, 100cqh)` (remove `68vh` cap). Wire `toInternal` to `clientToCanvasPoint(..., rotated)`; position all overlays `position: absolute` inside the rotated root with visual-bottom anchored to local `bottom` (`left: 0; right: 0; bottom: <offset>` — local axes already match visual landscape axes).
Acceptance:
- [ ] Portrait-held device renders visual landscape with square, undistorted canvas and accurate ink under finger. (Automated portrait rotation class, square geometry and rotated pointer ink-blit tests green; **Pending user verification on physical phone/tablet** for real finger accuracy.)
- [ ] Landscape-held / desktop renders unrotated; orientation change updates `rotated` live. (Automated unrotated initial state and live `matchMedia` change tests green; **Pending user verification on physical phone/tablet/desktop** rotation.)
- [x] Body overflow restored on unmount; no fixed overlay escapes the rotated root.
Verification:
- [x] `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
- [x] `npm run build`
Dependencies: T7.4
Files likely touched: `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/pages/ColoringDrawingPage.css`, `src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
Estimated scope: M

## Task T7.6: Drawing-page floating Dynamic Island + remove side-rail CSS
Description: Replace `.coloring-menu` bars with a bottom floating Dynamic Island that collapses to a compact pill (Back, Undo, Eraser, Clear All, Brushes & Colors, Download PNG) and expands to a tray (pencil/brush/spray, S/M/L, 16 color swatches, collapse button). Clear All confirmation and storage error banner render inside the workspace/island area without losing drawing context. Remove obsolete side-rail menu CSS (`coloring-menu--side`, `coloring-menu--bottom`, landscape/desktop rail media queries).
Acceptance:
- [x] TDD island tests: collapsed pill exposes all 6 main actions; expanding shows 3 tools, 3 sizes, 16 swatches; collapsing keeps paint layer and `canUndo`.
- [x] Clear All double confirmation and PNG download work from the island; es↔en control sizes unchanged (icon buttons or fixed min-width slots).
- [x] Zero `.coloring-menu--side` rules remain.
Verification:
- [x] `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`
- [x] `npm run build && npm run lint`
Completion notes: `<aside className="coloring-island">` holds the collapsed 6-button icon pill (`aria-label` + visually-hidden text + `aria-hidden` SVG, 48×48px slots), the non-modal tray (`role="group"`, no modal scrim, 3 tools at fixed 82px width, 3 sizes at 44px, 2×8 grid of 44px swatches with hex `aria-label` and active ring, collapse button with new `coloring.canvas.collapseTools` key in `es`/`en`), and Clear All `role="alertdialog"` card (mutually exclusive with tray). All overlays use `position: absolute` inside the workspace root (only `position: fixed` in the stylesheet is `.coloring-drawing` itself). Island/tray/collapse rules replaced all `.coloring-menu*` and `.coloring-popover*` blocks.
Dependencies: T7.3, T7.5
Files likely touched: `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/pages/ColoringDrawingPage.css`, `src/apps/coloring/pages/ColoringDrawingPage.test.tsx`, `src/i18n/es.ts`, `src/i18n/en.ts`
Estimated scope: L

## Task T7.7: Floating bottom islands on list pages + last-row clearance
Description: Add a shared `FloatingIsland` (`src/components/FloatingIsland.tsx`, `.css`, fixed at bottom with safe-area inset, `touch-action: pan-x pan-y` on controls) holding Volver + idioma per user-approved scope: Hub `/` (language selector), Coloring Hub `/coloring` (Back `to="/"` + language selector), Category `/coloring/:categoryId` (Back `to="/coloring"` + language selector). Remove header Back links / header language block; headers keep titles/subtitles only. On Coloring Hub and Category make `lang` stateful (`setStoredLang` + `setLang`) so island language changes update the page immediately. Add bottom padding (`island height + env(safe-area-inset-bottom) + margin`) to list roots so the island never covers the last card row. Keep language `aria-label` and Back accessible names stable.
Acceptance:
- [x] Language switcher works from each list island, updates visible labels immediately and persists to `localStorage`; navigation through coloring routes preserves language.
- [x] Back actions are reachable in the floating island on Coloring Hub and Category pages (and absent from headers); titles remain in headers.
- [ ] Last grid row fully visible above island on phone/tablet/desktop. (`padding-bottom: var(--island-clearance)` verified on base and `@media (min-width: 1024px)` rules by unit test, with no `overflow: hidden` on list roots; **Pending user verification on physical phone/tablet/desktop** for visual clearance.)
Verification:
- [x] `npm run test -- src/App.test.tsx src/apps/coloring/pages/ColoringHubPage.test.tsx src/apps/coloring/pages/ColoringCategoryPage.test.tsx`
- [x] `npm run build`
Completion notes: `src/components/FloatingIsland.tsx` + `.css` created (default-export-only component, fixed bottom pill with `env(safe-area-inset-bottom)`, blur with solid fallback, fixed-width `.floating-island-back` 116px and `.language-select` 136px so es↔en sizes never jump, `touch-action: pan-x pan-y` on controls). Added `FloatingIsland.test.tsx` (3 tests, TDD red→green) plus island placement/language switch tests in `App.test.tsx`, `ColoringHubPage.test.tsx` and `ColoringCategoryPage.test.tsx` (with `localStorage.clear()` in `beforeEach`).
Dependencies: T7.2, T7.3
Files likely touched: `src/components/FloatingIsland.tsx` (new), `src/components/FloatingIsland.css` (new), `src/components/Hub.tsx`, `src/components/Hub.css`, `src/apps/coloring/pages/ColoringHubPage.tsx`, `.css`, `.test.tsx`, `src/apps/coloring/pages/ColoringCategoryPage.tsx`, `.css`, `.test.tsx`, `src/App.test.tsx`
Estimated scope: L

## Task T7.8: Bilingual parity and selector migration
Description: Audit new i18n keys in both `src/i18n/es.ts` and `src/i18n/en.ts`, fixed-size slots for es↔en stability, and update test selectors/labels that moved into islands while keeping all existing persistence, real-time-blur, PNG and storage-error tests green.
Acceptance:
- [x] `en` typed against `es` covers 100% of keys; no control resizes between es and en.
- [x] Full test suite green with no skipped or deleted regressions.
Verification:
- [x] `npm run test`
- [x] `npm run lint`
Completion notes: Only new key is `coloring.canvas.collapseTools` (`'Ocultar herramientas'` / `'Hide tools'`); `en` is typed `TranslationShape` (`tsc` enforced) and `i18n.test.ts` passes. Full suite: **12 test files passed, 90 passed | 3 skipped (93)** (baseline before H7 was 9 files, 63 passed | 3 skipped (66); the 3 skipped are the unchanged pre-existing `it.skipIf(!hasCanvas())` tests in `src/apps/coloring/storage.test.ts` — zero skips added or removed). Lint exits 0 with 0 errors and 6 pre-existing warnings in untouched lines/files (`src/routes/coloring.tsx` ×2, `scripts/validate-svg.js` ×3, pre-existing `loadDraft` catch `setStorageError` in `ColoringDrawingPage.tsx`), i.e. 0 new warnings. Note: querying buttons inside the island test by pre-resolved element lists avoids repeated full-document `getByRole` accessible-name computation timeouts in slow jsdom workers.
Dependencies: T7.6, T7.7
Files likely touched: `src/i18n/es.ts`, `src/i18n/en.ts`, affected `*.test.tsx` and island CSS
Estimated scope: S

## Task T7.9: Full H7 verification gate + manual device checklist
Description: Run all automated gates and the manual phone/tablet/desktop checklist from `plan.md` §6 (visual landscape in both device orientations, ink accuracy, island expand/collapse, scrolling from cards/buttons, no zoom/selection, PNG export, draft persistence, es↔en stability).
Acceptance:
- [x] `npm run build`, `npm run test`, `npm run lint`, `npm run validate:svg` (80/80) all green.
- [x] `grep -rni "gallery" src/` → 0 matches; `touch-action` audit matches plan.
- [x] Manual checklist documented for the user to verify on phone, tablet and desktop (agent must not self-certify physical device checks).
Verification:
- [x] `npm run build && npm run test && npm run lint && npm run validate:svg`
- [x] `grep -rni "gallery"` (`grep -rni "gallery" src/` → exit 1, 0 matches)
Completion notes: All four automated commands exited 0 (`validate:svg` reported `80 drawing(s) checked, 0 failure(s)`). `engine.ts`, `storage.ts`, `index.html` and all SVG drawings were not modified during H7. The 6 manual physical-device items below are **Pending user verification on physical phone/tablet/desktop**.

Manual physical-device checklist (from `plan.md` §6 — agent has NOT run these on physical hardware):
- [ ] 1. Canvas, outlines and all island buttons visible immediately; square artwork undistorted. (Pending user verification on physical phone/tablet/desktop)
- [ ] 2. Drawing + tool selection + strokes + magic fill + undo + eraser + Clear All double confirmation work in island, both portrait-held and landscape-held device (visual landscape in both). (Pending user verification on physical phone/tablet)
- [ ] 3. Ink lands exactly under finger in rotated and unrotated modes; all 16 colors selectable; PNG download works; draft persists across reload and back navigation. (Pending user verification on physical phone/tablet/desktop)
- [ ] 4. Swiping from cards, links, buttons and selects scrolls Hub / Coloring Hub / Category smoothly; last row fully visible above island. (Pending user verification on physical phone/tablet/desktop)
- [ ] 5. No pinch/double-tap zoom; no text/element selection. (Pending user verification on physical phone/tablet)
- [ ] 6. Language switcher in island toggles es↔en with no control size jumps; storage quota/corrupt banner readable and dismissible inside workspace. (Pending user verification on physical phone/tablet/desktop)
Dependencies: T7.8
Files likely touched: None (verification only; fix findings in owning task)
Estimated scope: S

## Task T7.10: Sync project docs and status
Description: Keep existing docs truthful after H7: confirm `README.md` and `AGENTS.md` (absent) need no changes unless setup/usage changed; add a `CHANGELOG.md` Unreleased entry only if the file exists, otherwise link/confirm `docs/features/002-h7-drawing-ux/` as the current milestone record; mark `Status: Approved` in `spec.md`, `plan.md`, `tasks.md` only after user approval of this plan.
Acceptance:
- [x] Every touched doc command re-tested or marked N/A; no stale rule contradicts new code.
- [x] No ADR added (no costly-to-reverse decision); no fake edits.
Verification:
- [x] `npm run test` (if docs include commands)
- [x] Read-through of `docs/features/002-h7-drawing-ux/` for status consistency
Completion notes: `README.md` inspected — generic Vite template README with no H7-specific claims and no changed setup/usage scripts, so N/A and left unchanged. `AGENTS.md` is absent (confirmed). `CHANGELOG.md` does not exist → intentionally NOT created; `docs/features/002-h7-drawing-ux/` is confirmed as the H7 milestone record (H1–H6 folders are historical records left untouched). Status lines in `spec.md`, `plan.md` and `tasks.md` updated consistently: plan was approved 2026-12-29, implementation and automated gates completed green 2026-12-29, and physical-device checks remain pending user verification. No ADRs added. All `npm` commands referenced in these docs were executed during T7.1–T7.9.
Dependencies: T7.9
Files likely touched: `README.md` or `CHANGELOG.md` only if needed, `docs/features/002-h7-drawing-ux/spec.md`, `plan.md`, `tasks.md`
Estimated scope: S
