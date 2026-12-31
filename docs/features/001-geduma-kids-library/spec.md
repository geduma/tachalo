# Spec: Geduma Kids Library — H6 Adjustments (6 fixes)

Status: Approved | Stack: React 19 + TypeScript + Vite + React Router + pure CSS | Milestone: H6 | Completed: 2026-12-29 | Date: 2026-12-28

## 1. Objective
Apply 6 adjustments to the shipped MVP (H1–H5 gates green, completed 2026-12-28) without breaking existing behavior. Target users: young children coloring on phone/tablet. After H5, the coloring page paints correctly but the stroke only appears on finger lift; the canvas is boxed to 640px; cards are oversized; text can be selected; desktop looks like a stretched mobile app. H6 makes painting feel immediate, the canvas near full-screen, the UI compact and desktop-friendly, and prevents accidental text selection.

Non-goals:
- No backend, analytics, ads, CDNs with keys, or accounts (unchanged from H1–H5).
- No change to the paint engine's stroke math (engine already fixed in H5); only when/where frames are blitted to the visible canvas.
- No new drawing SVGs or catalog changes (all 80 already enabled in H5).
- No Tailwind or utility framework; pure CSS only.

## 2. Commands
- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build`
- `npm run test` — `vitest run`
- `npm run lint` — `oxlint`
- `npm run validate:svg` — `node scripts/validate-svg.js` (unchanged, all 80 PASS from H5)

## 3. Capability map (build order)
H6 bundles several independently testable capabilities. Modules in dependency order; design-tokens-extend first because layout/sizing depend on it. The wide visual-redesign module is GATED on design-direction confirmation (US-3) before any wide CSS rewrite.

| Module id | Responsibility | Depends on |
|---|---|---|
| ui-selection | Disable text/element selection globally (user-select, touch-callout, touch-action) | — |
| design-tokens-extend | Extend OKLCH tokens + size tokens for redesign (hierarchy, spacing, shapes, compact cards) | — |
| canvas-realtime | Blit each pointer-move point to the visible canvas (commitFrame after addPaintPoint) | — |
| canvas-fullscreen | Canvas near full-screen on mobile + tablet/desktop, aspect-ratio 1:1, no distortion | design-tokens-extend |
| cards-minimal | Cards occupy minimum necessary space in Hub / category / drawing grids | design-tokens-extend |
| desktop-layout | Adaptive desktop layout: side menu, appropriate canvas, mouse-friendly navigation | cards-minimal, canvas-fullscreen |
| visual-redesign | Full visual redesign (Apple HIG foundation, distinctive look, feedback, empty states, confirmations, popover) — GATED on design direction | design-tokens-extend |

Build order: ui-selection, design-tokens-extend, canvas-realtime (parallel) → canvas-fullscreen, cards-minimal → desktop-layout → visual-redesign (after design-direction approval).

## 4. Project Structure
- `src/index.css` — design tokens (OKLCH palette + size tokens; extended in H6)
- `src/components/Hub.css`, `src/components/AppCard.css` — hub cards (cards-minimal)
- `src/apps/coloring/pages/ColoringHubPage.css` — category grid (cards-minimal)
- `src/apps/coloring/pages/ColoringCategoryPage.css` — drawing grid (cards-minimal)
- `src/apps/coloring/pages/ColoringDrawingPage.css` + `.tsx` — canvas UI + engine wiring (canvas-realtime, canvas-fullscreen, desktop-layout, ui-selection)
- `src/apps/coloring/canvas/engine.ts` — PaintEngine (unchanged in H6; already fixed H5)
- `src/apps/coloring/data/catalog.ts` — CATEGORIES + READY_DRAWING_IDS (unchanged; all 80 ready from H5)
- `src/i18n/es.ts`, `src/i18n/en.ts` — localization strings (unchanged)

## 5. Code Style
Pure CSS, no utility framework. Tokens in `:root`. Every interactive button ≥44px touch target. File header comment per module. TypeScript strict. Example:

```css
button {
  min-width: 44px;
  min-height: 44px;
  padding: 10px 16px;
  border-radius: 12px;
}
```
All artifacts and code comments in English.

## 6. Testing Strategy
- vitest unit tests for engine (unchanged, H5 green) and catalog (unchanged).
- Existing page tests must keep passing (no H1–H5 regressions): ColoringDrawingPage, ColoringCategoryPage, ColoringHubPage, GalleryPage, App, i18n, storage.
- `npm run build`, `npm run test`, `npm run lint`, `npm run validate:svg` all green.
- Manual: real-time stroke on phone/tablet; canvas near full-screen on mobile + desktop; es↔en no resize; card compactness; no text selection; desktop side menu.

## 7. Boundaries
**Always do:** run build + test before considering a task done; keep H1–H5 behavior intact; pure CSS only; keep `geduma_kids_` localStorage prefix; never crash on storage quota/corruption.
**Ask first:** adding dependencies, changing CI config, renaming module ids, wide CSS rewrite before design direction is confirmed (visual-redesign gate).
**Never do:** commit secrets, edit vendor directories, remove failing tests without approval, use Tailwind, add backend/analytics/ads/CDNs with keys.

## 8. User Stories + Acceptance

**US-1 Real-time stroke (canvas-realtime)**
- Given a drawing page on mobile/tablet, when the user drags a finger across the canvas, then each point of the gesture is painted on the visible canvas immediately, not only on finger lift.
- Given a fast drag, then the stroke is continuous with no gaps.
- Acceptance (Given-When-Then): Given pointer move fires, when addPaintPoint is called, then commitFrame() (or takeDisplayFrame+blit) runs before the next pointer event so the visible canvas updates every frame.

**US-2 Near full-screen canvas (canvas-fullscreen)**
- Given the coloring page on mobile, then the canvas occupies nearly the full screen while keeping aspect-ratio 1:1.
- Given the coloring page on tablet/desktop, then the canvas occupies the available space without stretching or distorting the art on rotate/resize.
- Acceptance: .canvas-wrap no longer uses max-width 640px / max-height 60vh centering; it sizes to available space with aspect-ratio 1:1.

**US-3 Visual redesign direction (visual-redesign) — GATED**
- Given the app, then it uses an extended OKLCH token system with clear hierarchy, spacing, shapes, buttons ≥44px, visual feedback, empty states, confirmations, popover, in a distinctive (not generic) Apple-HIG-inspired style.
- Acceptance: design direction confirmed in chat before any wide CSS rewrite; pure CSS only.

**US-4 Cards with minimal space (cards-minimal)**
- Given Hub / category / drawing grids, then cards occupy the minimum space needed for their content (content-sized, not stretched to fixed heights).
- Acceptance: fixed card heights removed/relaxed; cards shrink to content; grid still readable.

**US-5 No text selection (ui-selection)**
- Given the app on mobile/tablet, then text, elements, canvas, buttons, and cards cannot be selected; touch callouts are disabled; touch-action: none applies to interactive elements.
- Acceptance: user-select: none, -webkit-user-select: none, -webkit-touch-callout: none, touch-action: none on canvas, buttons, cards, and app root.

**US-6 Desktop layout (desktop-layout)**
- Given the app on desktop, then it does not look like a stretched mobile app; it uses an adaptive layout with a side menu, appropriately sized canvas, and comfortable mouse navigation.
- Acceptance: desktop breakpoint shows side menu; canvas sized appropriately; hover/focus states for mouse.

## 9. Scope
**Functional:** F-1 real-time stroke; F-2 near full-screen canvas; F-3 visual redesign (gated on design direction); F-4 minimal cards; F-5 no text selection; F-6 desktop layout.
**Non-functional:** 60 FPS strokes on mid-range phones; pure CSS; no network; localStorage only; H1–H5 tests keep passing.

## 10. Edge cases
- Real-time blit on every pointer move could be heavy on low-end phones: blit only the dirty rect (frameDirty) — already supported by engine.takeDisplayFrame().
- Canvas resize on rotate: keep aspect-ratio 1:1, re-center; no art distortion.
- eraser/fill/undo still commit a frame on finish (unchanged behavior).
- Language switch mid-stroke: finish in-progress stroke first (unchanged from H5).

## 11. Open questions
- Confirm design direction (colors, shapes, spacing) before wide CSS rewrite of visual-redesign? [Owner: user in chat; revisit before T6.7.]
- Ship full visual redesign in H6, or token/compact-card subset first? [ASSUMPTION: full redesign in H6, gated by design-direction confirmation.]

## 12. Assumptions
- [ASSUMPTION] H1–H5 gates remain satisfied; this spec adds H6 on top.
- [ASSUMPTION] No backend, no analytics, no ads, no CDNs with keys, no accounts.
- [ASSUMPTION] Tests run in jsdom (vitest); canvas/storage mocked as in existing tests.
- [ASSUMPTION] engine.ts unchanged in H6; only ColoringDrawingPage.tsx handlePointerMove changes for US-1.
