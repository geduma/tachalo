# Tasks: Geduma Kids Library — H9 App Logo & Cross-Browser/iOS Favicon

Status: Implemented — automated gates green (2026-12-31); redesign 2x2 kids-app-catalog grid approved 2026-12-31; physical-device checklist in plan.md §6 pending user verification | Previous: Implemented automated gates green (2026-12-30) | Approved (2026-12-30) | Order: T9.1 → T9.2 → T9.3 → T9.4 → T9.5

## Task T9.1: Zero-dependency logo geometry, PNG/ICO encoders & generator
Description: Create `scripts/lib/logo-geometry.mjs` with `viewBox` 64×64, bold primitives (rounded/full-bleed tile + 2x2 rounded app-tile grid), `oklchToHex(L, C, h)`, cubic polygon sampling, 4× supersampled analytic rasterizer with source-over/opaque compositing, `logoSvgMarkup({ fullBleed, monochrome })`, `encodePngRgba`, `buildIco`; create `scripts/generate-icons.mjs` and add `"generate:icons"` to `package.json` scripts. Write Vitest unit tests first (TDD for encoders/hex). Redesign (2026-12-31): replaced coloring-palette/brush concept with 2x2 kids-app-catalog grid (sky/amber/mint/white).
Acceptance:
- [x] `oklchToHex(1,0,0) === '#ffffff'`, `oklchToHex(0,0,0) === '#000000'`; brand hexes exactly spec §2.
- [x] Generated SVGs contain no `<text>`/font/emoji; `safari-pinned-tab.svg` monochrome `#000000`.
- [x] PNG signature, IHDR 8-bit color type 6, filter byte 0, valid CRC32, single IDAT; ICO header `00 00 01 00`, count 3, in-bounds offsets; only `node:fs`, `node:path`, `node:zlib` imported.
Verification:
- [x] `npm run test -- <new geometry/encoder test file>` and `npm run lint`

Dependencies: None
Files likely touched: `scripts/lib/logo-geometry.mjs`, `scripts/generate-icons.mjs`, `scripts/*.test.ts` (or co-located), `package.json`
Estimated scope: L

## Task T9.2: Generate static `public/` icon assets & manifest
Description: Run `npm run generate:icons` to create `public/` and all 12 static files (SVGs, 16/32/48 PNGs, multi-size ICO, 180×180 opaque Apple icon, 192/512 any + maskable PNGs, `site.webmanifest`). Add binary/manifest tests reading actual files.
Acceptance:
- [x] All 12 files in `plan.md` §3 asset matrix exist; PNG IHDR dimensions match filenames; `apple-touch-icon.png` and maskable PNGs have alpha === 255 on every pixel.
- [x] `apple-touch-icon.png` and maskables have full-bleed opaque `#d02010` background with foreground in safe zones; rounded-tile variants use `rx=16`.
- [x] `favicon.ico` has 3 entries (16/32/48); `site.webmanifest` parses with exact `name`, `short_name`, `start_url`, `scope`, `display: "browser"`, `#fbf4e4` colors, correct `sizes`/`purpose` for every icon.
Verification:
- [x] `npm run generate:icons` (deterministic repeat run), `npm run test -- <icon binary test file>`

Dependencies: T9.1
Files likely touched: `public/*`, icon binary/manifest test file
Estimated scope: M

## Task T9.3: `index.html` head, `AppLogo` component, placements & contract tests
Description: Replace the single favicon link in `index.html` with the exact 9-tag head contract; create `src/components/AppLogo.tsx` + `AppLogo.css` (decorative inline SVG, `size = 44`); place in `.hub-header` before `<h1 className="hub-title">` and in `.coloring-hub-header` before the heading `<div>` with `Hub.css`/`ColoringHubPage.css` narrow-screen rules; add head-contract, geometry-parity and component tests.
Acceptance:
- [x] Viewport meta and `<title>` byte-identical; no `apple-mobile-web-app-capable`; exactly one `type="image/svg+xml"` icon; `theme-color` matches `^#[0-9a-fA-F]{6}$`; every `href` exists in `public/`.
- [x] `AppLogo` has `aria-hidden="true"`, `focusable="false"`, no role/alt, default 44×44; rendered `path d` and `circle` coords/fills match `public/favicon.svg`.
- [x] `getByText('Geduma Kids Library')` single match; `.coloring-hub-title` intact, no `<a>` added; no logo on `ColoringDrawingPage`; es↔en toggle leaves logo size attributes unchanged; `flex-shrink: 0` + `min-width: 0` text safety at 320px.
Verification:
- [x] `npm run test -- src/App.test.tsx src/apps/coloring/pages/ColoringHubPage.test.tsx src/components/AppLogo.test.tsx <head contract test>`

Dependencies: T9.2
Files likely touched: `index.html`, `src/components/AppLogo.tsx`, `AppLogo.css`, `AppLogo.test.tsx`, `src/components/Hub.tsx`, `Hub.css`, `src/apps/coloring/pages/ColoringHubPage.tsx`, `ColoringHubPage.css`, head contract test
Estimated scope: M

## Task T9.4: Full automated gates & invariant greps
Description: Run all build/test/lint/svg gates, assert `dist/` contains the declared static icon assets and manifest, and run invariant greps from `plan.md` §6 Gate D.
Acceptance:
- [x] `npm run build` green and `dist/` contains `favicon.ico`, `favicon.svg`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`.
- [x] `npm run test` ≥104 passed + all new tests, 3 pre-existing skips; `npm run lint` 0 errors / 0 new warnings; `npm run validate:svg` 80/80.
- [x] 0 `gallery` refs, `touch-action: none` only `.canvas-wrap`/`.paint-canvas`, 0 `45dvh`; no changes to `engine.ts` or 80 drawings.
Verification:
- [x] All commands and greps in `plan.md` §6 Gate D

Dependencies: T9.3
Files likely touched: None (verification only)
Estimated scope: S

## Task T9.5: Docs-sync & manual checklist handoff
Description: Check `README.md`/`CHANGELOG.md` for stale facts about favicon/logo and update only if needed; present the `plan.md` §6 physical-device checklist as pending user verification (do not self-certify); `plan.md` approval is recorded by the orchestrator before code starts, and after T9.4 green gates set `spec.md`, `plan.md` and `tasks.md` Status to Implemented (automated gates green, date) preserving the approval record.
Acceptance:
- [x] H9 docs internally consistent; Status reflects Approved/Implemented with approval record preserved; no git commands executed.
- [x] Manual iOS/Android/macOS/desktop checklist handed to user for physical-device verification.
Verification:
- [x] Read-through of `docs/features/004-h9-logo-favicon/` and grep for stale status text

Dependencies: T9.4
Files likely touched: `README.md`/`CHANGELOG.md` only if needed, `docs/features/004-h9-logo-favicon/*`
Estimated scope: S
