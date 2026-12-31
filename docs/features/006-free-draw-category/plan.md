# Plan: Free-Draw Category (Blank Canvas)

Status: Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "apruebo, ejecuta todo"); manual device check pending user verification | Milestone: H11 (Free-draw category) | Spec: `docs/features/006-free-draw-category/spec.md`

## 1. Approach

1. **Catalog (`src/apps/coloring/data/catalog.ts`)**
   - Add optional `blank?: boolean` to `ColoringDrawing` (English doc comment).
   - Append category `{ id: 'free-draw', titleKey: 'coloring.categories.freeDraw.title', icon: '✏️', drawings: [...] }` with a single drawing `{ id: 'free-draw-blank', categoryId: 'free-draw', titleKey: 'coloring.drawings.freeDraw.blank', svgPath: '', blank: true }`.
   - `READY_DRAWING_IDS` is already derived from `CATEGORIES`, so `free-draw-blank` is automatically ready/openable. Refresh stale header comments to describe 11 categories / 81 ready items (80 SVG line-art + 1 blank).
2. **SVG URLs (`src/apps/coloring/data/svg-urls.ts`)**
   - Leave `SVG_BY_ID` at the 80 SVG imports (no import for `free-draw-blank`). `getDrawingSvgUrl('free-draw-blank')` and `getCategoryPreviewUrl('free-draw')` naturally return `undefined`. Update file-top comment to clarify 80 line-art SVGs + 1 blank canvas without SVG.
3. **Cards (`CategoryCard.tsx/.css`, `DrawingCard.tsx/.css`)**
   - `CategoryCard`: when `!previewUrl`, render a decorative centered placeholder glyph/icon (`category.icon`, `aria-hidden="true"`, e.g. `.category-card-blank-glyph`) inside `.category-card-preview` alongside the existing corner icon chip. Pure CSS only; keep existing classes/structure and 1:1 preview box.
   - `DrawingCard`: when `ready && !previewUrl` (blank canvas), render inside the existing enabled `<Link>` preview a decorative placeholder glyph (e.g. `✏️`, `aria-hidden="true"`, class `drawing-card-blank-glyph`) instead of an empty box. Never render `drawing-card--disabled` or `comingSoon` badge for it.
4. **Drawing page (`src/apps/coloring/pages/ColoringDrawingPage.tsx`)**
   - `const isBlank = drawing?.blank === true`
   - `const svgUrl = ready && !isBlank ? getDrawingSvgUrl(drawing?.id ?? '') : undefined`
   - `const workspaceActive = Boolean(category && drawing && ready && (isBlank || svgUrl))`
   - Early return guard for comingSoon becomes `if (!ready || (!isBlank && !svgUrl))`.
   - Render `<img className="line-art" ...>` only when `svgUrl` is truthy (`{svgUrl && (...)}`).
   - Mask effect: when `isBlank` (and `ready`), build offscreen `CANVAS_WIDTH x CANVAS_HEIGHT` canvas, `clearRect`, set `maskRef.current = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)` (all alpha 0 -> bucket fillable everywhere), `svgImageRef.current = null`, cleanup clears `maskRef.current`. Keep SVG branch unchanged (`if (!isBlank && !svgUrl) return`).
   - Draft restore effect: gate on `workspaceActive` (instead of `ready && svgUrl`) with correct dependency array so blank-canvas drafts restore too.
   - PNG download and `autosave` already use `drawingId` and `maskRef.current` and work unchanged.
5. **i18n (`src/i18n/es.ts`, `src/i18n/en.ts`)**
   - `categories.freeDraw = { title: 'Dibujo libre' }` / `{ title: 'Free draw' }`.
   - `drawings.freeDraw = { blank: 'Lienzo en blanco' }` / `{ blank: 'Blank canvas' }`.
6. **Tests (TDD where practical; update intentional 10/80 pins)**
   - `catalog.test.ts`, `svg-urls.test.ts`, `App.test.tsx` (11 cards), `ColoringHubPage.test.tsx` (11 category cards; `'8 dibujos'` remains 10 and `'1 dibujo'` appears once — verify other assertions in that file).
   - Add coverage in `ColoringCategoryPage.test.tsx` (free-draw category card/link/enabled state/i18n), `ColoringDrawingPage.test.tsx` (blank canvas workspace renders without `.line-art`, transparent 1280x720 mask allows bucket fill, draft save/restore under `free-draw-blank`, PNG download passes 1280x720, back navigates to `/coloring/free-draw`), and `i18n.test.ts` (new keys resolve in es/en).
7. **Docs sync**: after all gates pass, set `spec.md`, `plan.md`, `tasks.md` Status to `Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "apruebo, ejecuta todo"); manual device check pending user verification` and mark tasks `[x]`.

## 2. File Scope Boundaries

ALLOWED: `src/apps/coloring/data/catalog.ts`, `catalog.test.ts`, `svg-urls.ts`, `svg-urls.test.ts`; `src/apps/coloring/components/CategoryCard.tsx`, `CategoryCard.css`, `DrawingCard.tsx`, `DrawingCard.css` (and a new `CategoryCard.test.tsx`/`DrawingCard.test.tsx` only if helpful); `src/apps/coloring/pages/ColoringCategoryPage.test.tsx`, `ColoringDrawingPage.tsx`, `ColoringDrawingPage.test.tsx`, `ColoringHubPage.test.tsx` (and `ColoringHubPage.tsx`/`CategoryCard` call sites only if strictly needed — expected unchanged); `src/i18n/es.ts`, `src/i18n/en.ts`, `src/i18n/i18n.test.ts`; `src/App.test.tsx`; `docs/features/006-free-draw-category/**`.

FORBIDDEN: any `.svg` file under `drawings/` (except tolerated `contact-sheet.svg` regeneration by `validate:svg`), `engine.ts`, `storage.ts`, `coordinates.ts`, `dimensions.ts`, `ColoringDrawingPage.css`, H9 files (`public/**`, `scripts/**`, `AppLogo.*`, `index.html`, `Hub.*`, `ColoringHubPage.tsx/.css`), `package.json`, other `docs/features/*`, any git command.

## 3. Gates

1. `npm run build` PASS.
2. `npm run test` PASS: 0 failures, exactly 3 pre-existing skips (`storage.test.ts`).
3. `npm run lint` PASS: 0 errors, <=6 pre-existing warnings (0 new).
4. `npm run validate:svg` PASS: 80/80 SVG files.
5. Invariants: 0 `gallery` in `src/`; `touch-action: none` only on `.canvas-wrap` and `.paint-canvas`; 0 `45dvh`/`68vh` in CSS; 80 SVG files untouched; `ColoringDrawingPage.css` unchanged.
