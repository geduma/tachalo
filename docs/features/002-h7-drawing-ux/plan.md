# Plan: Geduma Kids Library — H7 Drawing UX & Floating Island

Status: Implemented — automated gates green (2026-12-29); manual physical-device checklist in §6 pending user verification (not self-certified) | Plan approval: Approved (2026-12-29, user: "apruebo el plan, ejecutalo.") | Milestone gate: all 5 US automated gates green; physical-device verification left to user | Date: 2026-12-29

## 1. Root Causes → Direct Fixes

| # | Root cause (verified) | Fix |
|---|---|---|
| Bug 1 | `ColoringDrawingPage.tsx` missing `import './ColoringDrawingPage.css'`; raw 1024×1024 canvas pushes line art and menu off-screen | Restore import + `node:fs` source regression test; size `.canvas-wrap` from `.coloring-stage` container (`min(100cqw, 100cqh)`, `aspect-ratio: 1/1`), not `68vh` |
| Bug 3 | `touch-action: none` on interactive elements and cards in `src/index.css` (~139–148), `Hub.css`, `CategoryCard.css`, `DrawingCard.css`, `ColoringHubPage.css`, `ColoringDrawingPage.css` | Change to `pan-x pan-y` globally for buttons/links/selects/labels/cards/scroll containers; `manipulation` or `pan-x pan-y` on floating island buttons; keep `none` ONLY on `.canvas-wrap` and `.paint-canvas`; keep non-passive `touchmove` preventDefault only on `.canvas-wrap` |

Touch/overflow audit baseline (25 CSS declarations): `src/index.css` (124 `manipulation`, 147 `none`, 154 `pan-x pan-y`, 203 `.visually-hidden` overflow); `Hub.css` (55, 101, 182 `none`); `CategoryCard.css` (14 `none`, 50 preview overflow hidden); `DrawingCard.css` (14 `none`, 49 preview overflow hidden); `ColoringHubPage.css` (45 `none`); `ColoringDrawingPage.css` (12 full-screen overflow hidden — drawing page ONLY, 55 `none`, 113 wrap overflow hidden, 114 `none`, 136 `none`, 184 `none`, 238 `none`, 251 `pan-y`, 267 `none`, 314 `none`, 342 `none`, 431 `pan-y`, 473 `pan-y` — last two are side-rail CSS to remove). During implementation, grep `touch-action|overflow` across `src/**/*.css` and confirm no `height: 100vh` + `overflow: hidden` clipping on list pages.

## 2. Capability Map / Build Order (T7.1–T7.10)

| Module | Task IDs | Depends on |
|---|---|---|
| css-import-guard + test harness | T7.1 | — |
| touch-scroll | T7.2 | — |
| palette (theme + category tints + 16 paints) | T7.3 | — |
| coordinates (pure helper + tests) | T7.4 | T7.1 |
| landscape-rotation | T7.5 | T7.4 |
| floating-island (drawing) | T7.6 | T7.3, T7.5 |
| list-islands (Hub / Coloring Hub / Category) | T7.7 | T7.2, T7.3 |
| bilingual-and-docs | T7.8, T7.9, T7.10 | T7.6, T7.7 |

Order: T7.1 → T7.2 / T7.3 / T7.4 (parallel) → T7.5 → T7.6 / T7.7 (parallel) → T7.8 → T7.9 → T7.10. Checkpoints after T7.4 (canvas math + CSS proven), T7.7 (all islands working), T7.9 (all gates).

## 3. Key Technical Decisions

1. **Forced visual landscape (T7.5).** Keep `orientation` state via `window.matchMedia('(orientation: portrait)')` + `change` listener (test harness needs `matchMedia` mock in `src/setupTests.ts` — code phase: check first, add stub if absent). In portrait: render the whole workspace in a fixed rotated root: `position: fixed; top: 0; left: 0; width: 100dvh; height: 100vw; transform-origin: 0 0; transform: translateX(100vw) rotate(90deg); overflow: hidden`. Set `document.body.style.overflow = 'hidden'` while on this page and restore previous value on unmount. Landscape: unrotated full-viewport (`width: 100vw; height: 100dvh`). Canvas stays `1024×1024` internal, square on screen (`.coloring-stage` with `container-type: size`, `.canvas-wrap` `width/height: min(100cqw, 100cqh)`), leaving a dedicated strip for the island.
2. **Coordinate mapping (T7.4).** Extract `clientToCanvasPoint(clientX, clientY, rect, rotated, internalSize = 1024)` into `src/apps/coloring/canvas/coordinates.ts`; `rect` is a minimal `DOMRectLike` (`left, top, width, height`). Unrotated: `x = (clientX - rect.left) * N / rect.width`, `y = (clientY - rect.top) * N / rect.height`. Clockwise 90°: `cx = rect.left + rect.width/2`, `cy = rect.top + rect.height/2`, `lx = clientY - cy`, `ly = -(clientX - cx)`, `x = (lx + rect.height/2) * N / rect.height`, `y = (ly + rect.width/2) * N / rect.width`. Round and clamp to `[0, N]`. Tests assert all 4 corners + center in both modes (e.g. 512×512 rect at (0,0), N=1024: rotated TL→(0,1024), TR→(0,0), BR→(1024,0), BL→(1024,1024), center→(512,512)); unrotated TL→(0,0), TR→(1024,0), BR→(1024,1024), BL→(0,1024). Wire into `toInternal` in `ColoringDrawingPage.tsx`, passing `rotated = orientation === 'portrait'`.
3. **Containing-block trap (T7.5/T7.6).** `position: fixed` inside a transformed ancestor is positioned relative to that ancestor. All drawing overlays (floating island, expanded tray, Clear All confirmation, storage error banner, popover scrim) must be `position: absolute` inside the rotated root. Inside the rotated wrapper's own local coordinate system, **local CSS axes already match the visual landscape axes** (local +x = visual right, local +y = visual down; local bottom edge maps to visual bottom). Therefore standard local positioning applies: header/title at local `top`, **visual bottom island anchored at local `bottom` (`left: 0; right: 0; bottom: <offset>`)**, and the expanded tray grows upward from local `bottom` (toward smaller local `y`). Keep z-index above stage; respect local `env(safe-area-inset-bottom)`.
4. **Dynamic Island contract (T7.6).** Collapsed pill: Back, Undo, Eraser, Clear All, Brushes & Colors, Download PNG (icon or fixed-width labels with `aria-label`, ≥44px). Expanded tray: tool row (pencil/brush/spray), size row (S/M/L), 16 swatches with active ring (`aria-label` hex), close/collapse button; drawing context (paint layer, `canUndo`, draft) is unchanged on expand/collapse. Confirm Clear All inside island; storage error banner inside workspace. Delete obsolete `.coloring-menu--side`, `.coloring-menu--bottom`, `@media (orientation: landscape) and (min-width: 700px)` and `@media (min-width: 1024px)` side-rail rules from `ColoringDrawingPage.css`.
5. **List islands (T7.7).** Shared `FloatingIsland` component (`src/components/FloatingIsland.tsx` + `.css`, fixed at bottom with `env(safe-area-inset-bottom)`, pill shape, layered shadow, `user-select: none`, buttons/select `touch-action: pan-x pan-y` so list scrolling still works if a gesture starts on the island). Content per user-approved scope ("En inicio y categorías: Volver e idioma en una isla inferior flotante"): Hub `/` island holds the language `select` (`.hub-language` wrapper or label kept accessible with `aria-label` = `t('hub.language', lang)`); Coloring Hub `/coloring` island holds Back (`to="/"`, `aria-label` = `t('common.back', lang)`) + language `select`; Category `/coloring/:categoryId` island holds Back (`to="/coloring"`, `aria-label` = `t('common.back', lang)`) + language `select`. Headers keep titles/subtitles only (remove header Back links and header language block). On `ColoringHubPage` and `ColoringCategoryPage`, change `const [lang] = useState(getStoredLang)` to stateful `[lang, setLang]` with `setStoredLang` + `setLang` on change (same pattern as `Hub.tsx`) so switching language from the island updates the page immediately. List roots get bottom padding `calc(var(--island-height, 72px) + env(safe-area-inset-bottom) + var(--space-8))` so the final card row is never covered; verify `.hub`, `.coloring-hub`, `.coloring-category` do not clip with `overflow: hidden`.
6. **Palette (T7.3).** Rewrite `:root` primitives/domain/semantic tokens in `src/index.css` to a cohesive bright kid-friendly palette (warm light background, crisp white surfaces, saturated but balanced accent, darker AA-compliant accent-hover and text). Add `--cat-<name>` accent/tint tokens for all 10 categories and apply via `--category-accent` custom property on cards (icon chip, arrow, border tint) while `.category-card-preview` / `.drawing-card-preview` backgrounds stay white so black SVG line art remains crisp. Move `PALETTE` to `src/apps/coloring/canvas/palette.ts` with exactly 16 curated `PaintColor` entries: red, orange, amber, yellow, lime, green, teal, sky blue, royal blue, indigo, purple, pink, brown, peach/skin tone, gray, black. Default remains red.
7. **Bilingual stability (T7.8).** New i18n keys (island expand/collapse labels if needed) added to both `es.ts` and `en.ts`; `en.ts` stays typed as `TranslationShape`. Icon buttons with `aria-label` or fixed min-width slots so es↔en control widths/heights are identical. Update `ColoringDrawingPage.test.tsx`, `App.test.tsx`, `ColoringHubPage.test.tsx`, `ColoringCategoryPage.test.tsx` only where selectors/labels moved into an island; keep persistence, real-time-blur, PNG and error-banner assertions green.

Alternatives considered (rejected): OS-orientation lock via Screen Orientation API (unreliable on iOS Safari, does not handle rotation-lock); asking user to rotate device (violates US-5); keeping a side rail (violates US-4); disabling `touch-action` only on lists (fails when swipe starts on a card).

## 4. Exact Files in Scope

Created:
- `src/apps/coloring/canvas/coordinates.ts`, `src/apps/coloring/canvas/coordinates.test.ts`
- `src/apps/coloring/canvas/palette.ts`, `src/apps/coloring/canvas/palette.test.ts`
- `src/components/FloatingIsland.tsx`, `src/components/FloatingIsland.css`

Modified:
- `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `.css`, `.test.tsx`
- `src/index.css`, `src/setupTests.ts` (only if `matchMedia` mock missing)
- `src/components/Hub.tsx`, `.css`, `src/App.test.tsx`
- `src/apps/coloring/pages/ColoringHubPage.tsx`, `.css`, `.test.tsx`
- `src/apps/coloring/pages/ColoringCategoryPage.tsx`, `.css`, `.test.tsx`
- `src/apps/coloring/components/CategoryCard.tsx`, `.css`, `DrawingCard.css` (tint/touch)
- `src/apps/coloring/data/catalog.ts` (category accent metadata, if used)
- `src/i18n/es.ts`, `src/i18n/en.ts`
- `README.md` and/or `CHANGELOG.md` only if docs-sync finds stale facts (Task T7.10)

Deleted: none (obsolete side-rail CSS rules are removed inside `ColoringDrawingPage.css`). `src/apps/coloring/canvas/engine.ts`, `index.html`, `storage.ts`, all 80 SVGs: untouched.

## 5. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Pointer coordinates wrong under CSS rotation | Pure `clientToCanvasPoint` + corner/center tests in both modes; verify on real phone portrait-held and landscape-held before closing T7.5 |
| `position: fixed` inside transformed root escapes/misplaces island/tray | All drawing overlays `position: absolute` inside rotated root; anchor visual-bottom to local `bottom` (`left: 0; right: 0`); manual test in both orientations |
| Island or expanded tray covers last grid row or canvas | Bottom padding with `env(safe-area-inset-bottom)` + island height + margin on list pages; stage sized from available height with `min(100cqw, 100cqh)`; tray max-height/scroll on short landscape screens |
| iOS `touch-action` quirks (Safari partial support on some elements) | `pan-x pan-y` on all interactive/scrollable surfaces; keep non-passive `touchmove` preventDefault solely on `.canvas-wrap`; manual swipe test starting on cards/buttons |
| jsdom lacks `window.matchMedia` (page calls it in `useState` initializer and effect) | Check `src/setupTests.ts`; add mock returning `{ matches: false, addEventListener, removeEventListener }` with test override for portrait |
| Test selectors break when buttons move into island | Update selectors/labels intentionally; keep accessible names (`aria-label`) stable and run full `npm run test` after each task |
| es↔en control resize / i18n shape mismatch | Fixed min-width slots or icon-only buttons; `en` typed against `es`; run `i18n.test.ts` and full suite |
| Contrast regression in new palette | Check WCAG AA (≥4.5:1 body text, ≥3:1 large/borders) for text/accent pairs; keep previews white |

## 6. Verification Gates

Automated (must all pass before H7 done):
- `npm run build`
- `npm run test` (including new `coordinates.test.ts`, `palette.test.ts`, CSS-import guard, island expand/collapse and island language switcher tests; existing persistence / real-time-blur / PNG / error-banner / i18n tests green)
- `npm run lint`
- `npm run validate:svg` (80/80)
- `grep -rni "gallery" src/` → 0 matches
- `grep -rn "touch-action" src/**/*.css` → `none` only on `.canvas-wrap`, `.paint-canvas` (and internal clipped wrappers); no `none` on cards, buttons, links, selects

Manual checklist (phone, tablet, desktop):
1. Canvas, outlines and all island buttons visible immediately; square artwork undistorted.
2. Drawing + tool selection + strokes + magic fill + undo + eraser + Clear All double confirmation work in island, both portrait-held and landscape-held device (visual landscape in both).
3. Ink lands exactly under finger in rotated and unrotated modes; all 16 colors selectable; PNG download works; draft persists across reload and back navigation.
4. Swiping from cards, links, buttons and selects scrolls Hub / Coloring Hub / Category smoothly; last row fully visible above island.
5. No pinch/double-tap zoom; no text/element selection.
6. Language switcher in island toggles es↔en with no control size jumps; storage quota/corrupt banner readable and dismissible inside workspace.
