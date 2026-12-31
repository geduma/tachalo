# Tasks: Free-Draw Category (Blank Canvas)

Status: Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "apruebo, ejecuta todo") | Order: T11.1 → T11.2 → T11.3 → T11.4

## T11.1 — Catalog, SVG URL map and i18n (TDD)
- [x] Update `catalog.test.ts`, `svg-urls.test.ts` and `i18n.test.ts` first with 11-category / 81-item / 80-SVG + `free-draw-blank` blank contract assertions (red), then implement `catalog.ts`, `svg-urls.ts` comment, `es.ts`/`en.ts` keys to pass (green).

## T11.2 — Card placeholders and category page tests
- [x] Render clean placeholder glyph in `CategoryCard` when `!previewUrl` and in `DrawingCard` when `ready && !previewUrl` (pure CSS in their `.css` files, no broken ``, no disabled badge for blank item).
- [x] Update `ColoringHubPage.test.tsx` and `App.test.tsx` category card counts (11 cards, 10 `'8 dibujos'`, 1 `'1 dibujo'`), and add `ColoringCategoryPage.test.tsx` free-draw navigation/i18n tests.

## T11.3 — Blank canvas workspace in ColoringDrawingPage (TDD)
- [x] Add failing tests in `ColoringDrawingPage.test.tsx` for `/coloring/free-draw/free-draw-blank` (workspace renders at 1280x720 without `.line-art` or comingSoon; transparent 1280x720 mask enables real/spied bucket fill; draft restore and autosave under `free-draw-blank`; PNG flatten at 1280x720; Back to `/coloring/free-draw`).
- [x] Implement `isBlank`/`svgUrl`/`workspaceActive`, mask empty-ImageData branch, conditional `.line-art`, and draft effect guard in `ColoringDrawingPage.tsx` to green.

## T11.4 — Full gates and docs sync
- [x] Run `npm run build`, `npm run test` (0 fail, 3 skips), `npm run lint` (0 errors, <=6 pre-existing warnings), `npm run validate:svg` (80/80) and invariant greps.
- [x] Mark tasks `[x]` and update `spec.md`, `plan.md`, `tasks.md` statuses to Implemented preserving approval records.
