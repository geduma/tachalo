# Implementation Plan — Geduma Kids Library H6 Adjustments

Status: Approved | Milestone: H6 | Completed: 2026-12-29 | Gate: all four verification commands green

## 1. Milestones
H1–H5 remain approved and implemented (gates green). H6 adds the 9 adjustments (US-1..US-9 per spec) and is completed on 2026-12-29: `npm run build` PASS, `npm run test` PASS (9 files, 63 passed, 3 skipped), `npm run lint` PASS (0 errors, 7 warnings), `npm run validate:svg` PASS (80/80).

| ID | Scope | Done when | Gate |
|---|---|---|---|
| H6 | 9 adjustments (US-1..US-9) | All H6 tasks green; `npm run build` + `npm run test` + `npm run lint` + `npm run validate:svg` pass | User approval of this plan + manual check phone/tablet/desktop |

## 2. Capability map (build order)
| Module id | Responsibility | Depends on |
|---|---|---|
| canvas-realtime | Blit each pointer-move point to visible canvas (US-1) | — |
| no-zoom-no-select | Disable zoom + text/element selection globally (US-5, US-7) | — |
| gallery-removal | Delete gallery page/route/storage/i18n/tests; keep draft + PNG (US-9) | — |
| card-previews | SVG previews in category + drawing cards (US-8) | gallery-removal (frees card space) |
| cards-minimal | Content-sized cards, drop fixed 300px heights (US-4) | card-previews |
| canvas-fullscreen | Near full-screen canvas, aspect 1:1, no distortion (US-2) | no-zoom-no-select |
| desktop-layout | Side menu, sized canvas, mouse states at desktop breakpoint (US-6) | canvas-fullscreen, cards-minimal |
| visual-redesign | Full visual redesign, OKLCH tokens, HIG foundation (US-3) | all layout modules |
| verification | build + test + lint + validate:svg + docs sync | all |

Build order: **canvas-realtime, no-zoom-no-select, gallery-removal (parallel) → card-previews → cards-minimal → canvas-fullscreen → desktop-layout → visual-redesign → verification**.

## 3. Files in scope
- `src/apps/coloring/pages/ColoringDrawingPage.tsx` — commitFrame on pointer-move (US-1); remove gallery button/saveToGallery usage (US-9)
- `src/apps/coloring/pages/ColoringDrawingPage.css` — fullscreen canvas, desktop layout, no-selection (US-2, US-5, US-6)
- `src/index.html` — viewport zoom disabled (US-7)
- `src/index.css` — global no-selection/no-zoom, design tokens, redesign base (US-3, US-5, US-7)
- `src/apps/coloring/storage.ts` — remove gallery store, keep draft + flattenArtwork (US-9)
- `src/apps/coloring/storage.test.ts` — remove gallery tests, keep draft/flatten tests (US-9)
- `src/routes/coloring.tsx` — remove `/coloring/gallery` (US-9)
- `src/apps/coloring/pages/GalleryPage.tsx`, `GalleryPage.css` — **deleted** (US-9)
- `src/apps/coloring/pages/GalleryPage.test.tsx` — **deleted** (US-9)
- `src/i18n/es.ts`, `src/i18n/en.ts` — remove `coloring.gallery.*`, `coloring.canvas.gallery` (US-9)
- `src/apps/coloring/components/CategoryCard.tsx`, `DrawingCard.tsx` + CSS — SVG previews, compact sizing (US-8, US-4)
- `src/apps/coloring/pages/ColoringHubPage.css`, `ColoringCategoryPage.css` — compact cards (US-4)
- `src/components/Hub.css`, `AppCard.css` — compact cards, redesign (US-4, US-3)
- `src/apps/coloring/pages/ColoringDrawingPage.test.tsx` — update for gallery removal (US-9)

## 4. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Blit every move drops frames on low-end phones | Blit only dirty rect via takeDisplayFrame(); measure on phone |
| Full-screen canvas distorts art on rotate | Keep aspect-ratio 1:1, size to min(available w, h); test rotate |
| Gallery removal breaks tests/imports | Grep all gallery references; update tests in same task |
| Previews shift layout / slow category load | Fixed preview box size, lazy SVG loading |
| Desktop side menu conflicts with bottom-bar logic | Breakpoint-based CSS; keep portrait bottom bar intact |

## 5. Verification
- `npm run build`, `npm run test`, `npm run lint`, `npm run validate:svg` green
- Manual: stroke visible while dragging; canvas near full-screen mobile + desktop; no text selection; no pinch/double-tap zoom; previews shown; no gallery anywhere; PNG download works; draft survives reload; es↔en no resize; desktop side menu.

## 6. Gates
- Plan approval: user says "approved" / "implement it" / "start implementation" (recorded as `Status: approved` + date here).
- No code runs before approval.
- validate:svg green (80/80 unchanged).
