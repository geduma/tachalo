# Tasks — Coloring Studio MVP (H1–H4)

## H1 — Scaffold, hub, registry, i18n
T1.1 Scaffold Vite + React + TypeScript + Tailwind + React Router + Vitest; scripts: build, dev, test, validate:svg.
- AC: `npm run build`, `npm run dev`, `npm test` all pass.
- Verification: run the three scripts.

T1.2 i18n layer: es.ts + en.ts typed against es.ts; es default; missing key in en.ts fails build; runtime fallback to es; language persists (localStorage) and switches instantly.
- AC: build fails when an en key is removed; UI changes language without reload; reload keeps language.
- Verification: remove an en key → build fails; toggle ES/EN → instant switch + reload persists.

T1.3 Hub: registry in src/config/apps.ts; coloring card + "Coming Soon" cards; ES/EN switch; responsive grid.
- AC: hub renders coloring card; switch changes UI language.
- Verification: visual check on mobile viewport.

## H2 — Routes, 10 categories, catalog, placeholders
T2.1 Catalog data: 10 categories × 8 drawings (§9 of first-spec.md) with titleKey es/en and svgPath.
- AC: 80 entries, IDs <category>-<slug>, paths match src/apps/coloring/drawings/<category>/<slug>.svg.
- Verification: script counts 80 entries.

T2.2 Routing: /, /coloring, /coloring/:categoryId, /coloring/:categoryId/:drawingId; category grid, drawing cards, disabled placeholder for undrawn drawings.
- AC: tapping category → drawings list; tapping drawing → coloring screen loads its SVG; deep link survives reload.
- Verification: navigate in portrait and landscape; reload a deep link.

## H3 — Canvas engine, menus, fill, undo, validator
T3.1 Canvas engine: 1024×1024 paint layer with SVG line art on top (pointer-events: none); square canvas scales to fit; touch-action: none, one active pointer.
- AC: stroke renders; canvas survives orientation change without losing artwork.
- Verification: draw, rotate device, artwork intact.

T3.2 Freehand tools: Pencil, Brush, Spray in S/M/L; default Brush M #EF4444.
- AC: tool/size/color selectable; default opens correct.
- Verification: draw with each tool/size.

T3.3 Floating menu: Back, Undo, Eraser, Clear All, Brushes & Colors, Save/Download; bottom bar portrait / side bar landscape; popover leaves ≥85% viewport height in portrait.
- AC: all six actions reachable; canvas usable with popover open.
- Verification: portrait and landscape.

T3.4 Magic Fill: offscreen SVG mask; flood fill bounded by line art; +2 px under line; tap on line does nothing.
- AC: region fills without crossing lines; line tap is a no-op.
- Verification: tap each closed region of cat.svg and car.svg.

T3.5 Undo: ≥20 steps covering strokes, fills, eraser, Clear All; stores changed rectangles, not full copies.
- AC: 20 Undo taps reverse all actions in order.
- Verification: paint 20+ actions, tap Undo 20 times.

T3.6 Reference SVGs: animals/cat.svg and vehicles/car.svg per §10 contract; npm run validate:svg passes and builds contact sheet.
- AC: validator passes; contact sheet generated for human approval.
- Verification: run npm run validate:svg.

T3.7 Tests: Vitest tests for flood fill, undo and gallery.
- AC: `npm test` passes.
- Verification: run npm test.

## H4 — Draft, gallery, PNG export
T4.1 Draft autosave: save paint layer + drawingId after each stroke/fill with geduma_kids_ prefix; restores on reload (undo history not restored); opening another drawing saves draft to gallery first; Clear All clears draft.
- AC: reload keeps artwork; reopening drawing restores draft.
- Verification: paint, reload, confirm restoration.

T4.2 Local gallery: key geduma_kids_coloring_gallery_v1; flattened JPEG 768 px q0.8; view, download, delete with confirmation; cap 20 (21st removes oldest); quota or corruption never crashes, localized message + icon.
- AC: save 21 artworks → oldest removed; corrupted data shows message, app keeps running.
- Verification: loop saves; inject corrupted key → message shown, no crash.

T4.3 PNG export: white background, colors and outlines.
- AC: downloaded PNG shows artwork with white background.
- Verification: download and inspect.

T4.4 Clear All: confirmation via two large icon buttons (Cancel / Confirm).
- AC: canvas empties only after both confirmations.
- Verification: tap Cancel → nothing clears; tap Confirm → cleared.

## Exit
All H1–H4 tasks done, build + tests + validate:svg pass. Then child-test gate (human, phone + tablet) before H5.
