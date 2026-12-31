# Spec: Geduma Kids Library — H7 Drawing UX & Floating Island

Status: Implemented — automated gates green (2026-12-29); manual physical-device checklist in plan.md §6 pending user verification (not self-certified) | Plan approval: Approved (2026-12-29, user: "apruebo el plan, ejecutalo.") | Stack: React 19 + TypeScript + Vite + React Router + pure CSS | Milestone: H7 | Date: 2026-12-29

## 1. Objective & Context

H1–H6 are shipped (80 SVGs, 10 categories × 8 drawings, draft autosave, PNG download, bilingual es/en). On a real phone, H6 left five defects: the drawing page shows neither the canvas nor its buttons, the palette feels flat, swiping over cards/blocks does not scroll, buttons sit in rigid bars, and the drawing workspace is not always landscape. H7 targets children coloring on phone/tablet (and desktop): the drawing page must be usable immediately in visual landscape, all actions must live in a floating bottom Dynamic Island, lists must scroll freely, and the whole app must use a harmonious kid-friendly palette with a richer 16-color paint set.

Root causes confirmed by read-only inspection:
- **Canvas/buttons invisible:** `src/apps/coloring/pages/ColoringDrawingPage.tsx` is missing `import './ColoringDrawingPage.css'` (the only page in `src/` without its CSS import). Without it, `.paint-canvas` renders at raw 1024×1024px, `.line-art` and `.coloring-menu` fall off-screen.
- **Scroll blocked:** `src/index.css` (~lines 139–148) sets `touch-action: none` on `button, a, select, label, [role='button'], canvas, .canvas-wrap, .coloring-popover`; plus `Hub.css` (`.app-card`, `.app-card-button`, `.language-select`), `CategoryCard.css` (`.category-card`), `DrawingCard.css` (`.drawing-card`), `ColoringHubPage.css` (`.coloring-hub-back`, `.coloring-category-back`) and `ColoringDrawingPage.css` (`.coloring-drawing-back--button`). A swipe starting on any of these cannot pan.

Non-goals / invariants (must not regress):
- No gallery anywhere (zero `gallery` references in `src/`); draft autosave (`geduma_kids_draft_v1`, `saveDraft`/`loadDraft`/`clearDraft`) and PNG download via `flattenArtwork` only.
- Real-time stroke while dragging (`commitFrame()` in `handlePointerMove`), magic fill on tap, undo ≥20, Clear All double confirmation, eraser, pencil/brush/spray, S/M/L sizes, storage-error banner.
- No zoom (`index.html` viewport keeps `maximum-scale=1.0, user-scalable=no`), no text/element selection (`user-select: none`, `-webkit-touch-callout: none` stay), 80 SVGs unchanged (`npm run validate:svg`), pure CSS only, no git commits.
- Bilingual parity: es default, `en` typed against `es`; new keys added to both `src/i18n/es.ts` and `src/i18n/en.ts`; icon/fixed-slot sizing so control dimensions do not jump between languages.

## 2. Capability Map (dependency order)

| Module id | Responsibility | Depends on |
|---|---|---|
| css-import-guard | Restore drawing CSS import + regression test; jsdom matchMedia mock check | — |
| touch-scroll | Replace blocking `touch-action: none` with `pan-x pan-y` outside ink surfaces; overflow audit | — |
| palette | Harmonious app theme tokens + per-category accent/tint + 16-color paint palette | — |
| coordinates | Pure, unit-testable rotated/unrotated pointer→canvas mapping | css-import-guard |
| landscape-rotation | Forced visual-landscape workspace + rotated pointer wiring + absolute positioning | coordinates |
| floating-island | Collapsed/expanded bottom Dynamic Island on drawing page; remove side-rail CSS | landscape-rotation, palette |
| list-islands | Floating bottom islands on Hub / Coloring Hub / Category + bottom padding | palette, touch-scroll |
| bilingual-and-docs | i18n keys, fixed-size slots, test selector updates, docs sync | floating-island, list-islands |

Build order: `css-import-guard`, `touch-scroll`, `palette`, `coordinates` → `landscape-rotation` → `floating-island`, `list-islands` → `bilingual-and-docs`.

## 3. User Stories & Acceptance

- **US-1 Visible canvas, outlines and tools:** As a child opening a drawing, I see the square canvas with line art and all action buttons immediately.
  - Given any drawing route When the page loads Then `ColoringDrawingPage.css` is imported and applied, `.paint-canvas` + `.line-art` overlap 1:1, and a test reading the component source via `node:fs` asserts the CSS import so it cannot regress.
  - Given the landscape workspace When `.coloring-stage` sizes `.canvas-wrap` Then it uses available height with `aspect-ratio: 1/1` and `width/height: min(100cqw, 100cqh)` (no `68vh` portrait cap), leaving room for the island without overlap.

- **US-2 Kid-friendly palette (theme + paint colors):** As a child and parent, the whole app looks bright, harmonious and readable, and I have many paint colors.
  - Given any page When rendered Then new theme tokens give distinct, harmonious backgrounds, surfaces, buttons and accents with WCAG AA contrast for text, ≥44px targets, and a distinct accent/tint per one of the 10 coloring categories while preview sheets stay white/clean so black line art stays crisp.
  - Given the drawing island's color tray When opened Then ~16 (16 exactly) curated paint colors are selectable, covering reds, oranges, yellows, greens, blues, purples, pink, browns, peach/skin tone, gray and black, and selecting one paints with it.

- **US-3 Touch scrolling over components:** As a child swiping a list, the page scrolls even if my finger starts on a card or button.
  - Given Hub, Coloring Hub or Category page When swiping from a card, link, button or select Then `touch-action: pan-x pan-y` permits single-finger panning and scroll works smoothly.
  - Given any page When a two-finger pinch or double-tap occurs Then zoom stays disabled; given the drawing ink surface Then `touch-action: none` and the non-passive `touchmove` `preventDefault` listener on `.canvas-wrap` still block page pan while painting.

- **US-4 Floating bottom Dynamic Island:** As a child, I reach every action from a compact floating bottom pill that expands when I need tools and collapses back without losing my drawing.
  - Given the drawing page When collapsed Then a bottom island holds Back, Undo, Eraser, Clear All, Brushes & Colors and Download PNG, all ≥44px and clickable; obsolete side-rail menu CSS is gone.
  - Given Brushes & Colors tapped When expanded Then the island morphs into a tray with pencil/brush/spray, S/M/L sizes and 16 color swatches, and collapsing preserves the paint layer, undo history and draft.
  - Given Clear All tapped When confirmation opens inside the island Then Yes/No confirmations work without losing drawing context; storage error banner also renders inside the workspace/island area.
  - Given list pages When rendered Then the floating bottom island holds Volver/idioma actions (Hub `/`: language selector; Coloring Hub `/coloring` and Category `/coloring/:categoryId`: Back link with `aria-label` = `common.back` + language selector updating `lang` state and `setStoredLang` immediately; headers keep titles/subtitles only) and list bodies have bottom padding `env(safe-area-inset-bottom) + island height + margin` so the island never covers the last row.

- **US-5 Always-landscape drawing with accurate ink:** As a child holding the phone in portrait (or with rotation locked), the drawing screen still appears in landscape and paint lands exactly under my finger.
  - Given viewport `matchMedia('(orientation: portrait)').matches` When on the drawing page Then the entire workspace (stage/canvas, island, expanded tray, confirmations, storage banner) renders inside a fixed rotated wrapper sized `width: 100dvh; height: 100vw` with `transform-origin: 0 0; transform: translateX(100vw) rotate(90deg)`, and `overflow: hidden` is set on body while mounted and restored on unmount; in landscape it renders unrotated full-viewport.
  - Given any pointer event When mapped via `clientToCanvasPoint(clientX, clientY, rect, rotated, internalSize = 1024)` Then unrotated uses `(clientX - rect.left) * N / rect.width`, `(clientY - rect.top) * N / rect.height`, and clockwise-rotated uses `lx = clientY - (rect.top + rect.height / 2)`, `ly = -(clientX - (rect.left + rect.width / 2))`, `x = (lx + rect.height / 2) * N / rect.height`, `y = (ly + rect.width / 2) * N / rect.width`, clamped/validated to `[0, N]`; unit tests cover all 4 corners and center in both modes.
  - Given a rotated ancestor When positioning island, tray, confirmations and banner Then they use `position: absolute` inside the rotated root (not `position: fixed`) so they sit at the visual bottom of the landscape screen, never off-screen; the paint canvas stays 1024×1024 internal and square.

## 4. Scope

Functional:
- F-1 Restore `ColoringDrawingPage.css` import + regression test; check/add `matchMedia` mock in `src/setupTests.ts`.
- F-2 Global and component `touch-action` fix + `overflow` audit; keep zoom/selection disabled.
- F-3 New app theme tokens, 10 per-category accent/tint tokens, 16-color paint palette.
- F-4 Pure `clientToCanvasPoint` helper + corner/center tests; wire into `toInternal`.
- F-5 Forced visual-landscape rotated workspace + absolute-positioned overlays + body overflow lifecycle.
- F-6 Drawing Dynamic Island (collapsed pill, expanded tray, Clear All confirmation, download, error banner) + remove side-rail CSS.
- F-7 List-page floating bottom islands + bottom safe padding.
- F-8 Bilingual keys in `es.ts`/`en.ts`, fixed control slots, updated tests, docs sync.

Non-functional: WCAG AA readable text, ≥44px touch targets, no layout shift es↔en, pure CSS, 80/80 SVG validation, zero gallery references.

Edge cases: orientation change mid-session (listener updates rotated state), jsdom lacking `matchMedia`, pointer drag starting near canvas edges (clamp), `position: fixed` containing-block trap under CSS transform, expanded island on short landscape screens (scrollable tray or compact grid), last grid row clearance with safe-area-inset, storage quota/corrupt banner while rotated.

## 5. Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build`
- `npm run test` — `vitest run`
- `npm run lint` — `oxlint`
- `npm run validate:svg` — `node scripts/validate-svg.js` (80/80 PASS)
- `grep -rni "gallery" src/` — must return 0 matches

## 6. Project Structure

- `src/index.css` — design tokens, base `touch-action`, selection/zoom rules
- `src/components/Hub.tsx`, `Hub.css`, `AppCard.css` — app hub
- `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `.css`, `.test.tsx` — drawing workspace + island
- `src/apps/coloring/pages/ColoringHubPage.tsx`, `.css`, `.test.tsx` — category list
- `src/apps/coloring/pages/ColoringCategoryPage.tsx`, `.css`, `.test.tsx` — drawing list
- `src/apps/coloring/components/CategoryCard.css`, `DrawingCard.css` — card touch/preview/tint
- `src/apps/coloring/canvas/` — `engine.ts` (unchanged), new `coordinates.ts`, `coordinates.test.ts`, `palette.ts`
- `src/apps/coloring/data/catalog.ts` — category metadata (accent tokens/tints)
- `src/components/FloatingIsland.tsx`, `.css` — shared list-page island (new)
- `src/i18n/es.ts`, `en.ts`, `i18n.test.ts` — bilingual strings
- `src/setupTests.ts`, `src/App.test.tsx` — test harness and route tests
- `docs/features/002-h7-drawing-ux/spec.md`, `plan.md`, `tasks.md` — this milestone

## 7. Code Style

Pure CSS with `:root` tokens, no utility frameworks; TypeScript strict; English-only identifiers and comments; ≥44px interactive targets; fixed width/min-width slots for bilingual text. Example:

```ts
export function clientToCanvasPoint(
  clientX: number,
  clientY: number,
  rect: DOMRectLike,
  rotated: boolean,
  internalSize = 1024,
): { x: number; y: number } {
  // rotated: clockwise 90deg maps local (lx, ly) to screen offset (-ly, lx)
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const lx = rotated ? clientY - cy : clientX - rect.left
  const ly = rotated ? -(clientX - cx) : clientY - rect.top
  const denomX = rotated ? rect.height : rect.width
  const denomY = rotated ? rect.width : rect.height
  const baseX = rotated ? rect.height / 2 : 0
  const baseY = rotated ? rect.width / 2 : 0
  return {
    x: clamp((lx + baseX) * internalSize / denomX, internalSize),
    y: clamp((ly + baseY) * internalSize / denomY, internalSize),
  }
}
```

## 8. Testing Strategy

Vitest + @testing-library/react (jsdom). TDD: write failing tests before implementation for (a) CSS import guard via `node:fs` `readFileSync(new URL('./ColoringDrawingPage.tsx', import.meta.url), 'utf8')`, (b) `clientToCanvasPoint` 4 corners + center in both rotated and unrotated modes, (c) island collapsed/expanded behavior and Clear All confirmation, (d) 16 paint colors, (e) language switcher from island on list pages. Keep all existing persistence, real-time-blur, PNG and error-banner tests green, adapting only selectors/labels that moved into the island. Manual device checklist in `plan.md`.

## 9. Boundaries

- **Always do:** TDD red→green for new logic; run build/test/lint/validate:svg; keep es↔en parity; keep ≥44px targets and WCAG AA contrast.
- **Ask first:** Adding dependencies, changing viewport meta, deleting files, changing the paint engine math or SVG assets.
- **Never do:** Product code or commits in this spec phase; reintroduce `touch-action: none` on scrollable surfaces; add a gallery; use Tailwind.

## 10. Assumptions & Open Questions

Assumptions:
- [ASSUMPTION] 16 paint colors is the intended "~16" count; all 10 categories get 10 distinct accent/tint pairs from the new theme tokens.
- [ASSUMPTION] `index.html` viewport meta stays unchanged; `pan-x pan-y` plus `user-scalable=no` is sufficient to block pinch/double-tap zoom.
- [ASSUMPTION] iOS Safari honors `touch-action: pan-x pan-y` on buttons/cards; the non-passive `touchmove` guard remains exclusively on `.canvas-wrap`.

Open questions: None (all discovery questions answered by the user).
