# Implementation Plan — Coloring Studio MVP (H1–H4)

## Hitos (MVP)
| ID | Alcance | Criterio de salida |
|---|---|---|
| H1 | Scaffold (Vite, React, TS, Tailwind, Vitest, React Router), hub, app registry, i18n es/en | `npm run build` passes; language persists on reload |
| H2 | Routes, 10 categories × 8 drawings catalog data, category grid, drawing cards, placeholders | Navigation works in portrait and landscape; deep link survives reload |
| H3 | Canvas engine (freehand Brush/Pencil/Spray S/M/L, default Brush M #EF4444), floating menus, magic fill, undo 20 steps; reference SVGs animals-cat + vehicles-car; validator | Freehand and fill pass on a real phone; `npm run validate:svg` passes |
| H4 | Draft autosave, local gallery (max 20, JPEG 768 q0.8), PNG export, Clear All double confirmation | Work survives reload; PNG shows colors and lines |

## Archivos por hito (solo lo necesario)
H1: package.json, vite.config.ts, tailwind.config.js, tsconfig.json, index.html; src/main.tsx, src/App.tsx, src/routes.tsx; src/i18n/{es.ts,en.ts,index.ts}; src/config/apps.ts; src/components/Hub/, src/components/LanguageSwitch/; vitest setup

H2: src/config/catalog.ts (10 categories × 8 drawings, titleKey es/en, svgPath); src/apps/coloring/components/{CategoryGrid,DrawingCard,PlaceholderDrawing}; routes /, /coloring, /coloring/:categoryId, /coloring/:categoryId/:drawingId

H3: src/apps/coloring/canvas/ (layers, strokes, flood fill, undo with changed rectangles); src/apps/coloring/components/{FloatingMenu,BrushesColorsPopover}; src/apps/coloring/drawings/animals/cat.svg, vehicles/car.svg; src/lib/validate-svg.ts + validate:svg script; Vitest flood-fill/undo tests

H4: src/lib/storage.ts (geduma_kids_* keys, draft, gallery cap 20, quota/corruption handling); src/apps/coloring/components/{Gallery,Autosave}; PNG export (canvas toDataURL download); Clear All confirmation dialog

## Riesgos y mitigaciones
- Flood-fill leaks → SVG contract (viewBox 0 0 512 512, stroke #111827, fill none, 5–15 closed regions, max 8 KB) + validator + human contact-sheet approval.
- Storage quota → cap 20, JPEG q0.8, never crash; localized message + icon on quota/corruption.
- Accidental touches → 44×44 px buttons, spacing, double Clear All confirmation, autosave after each stroke/fill.
- SVG quality → small batches, human approval per batch.
- Deep links on reload → React Router history + static build on Cloudflare Pages.

## Gates
- End of each H1–H4 milestone: build + tests pass.
- Post-H4 (child test, human-run on phone + tablet): after one demo, the child colors, switches tool and saves without losing work. Do not start H5 without written approval.
