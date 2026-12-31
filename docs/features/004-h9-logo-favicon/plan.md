# Plan: Geduma Kids Library — H9 App Logo & Cross-Browser/iOS Favicon

Status: Implemented — automated gates green (2026-12-31); redesign 2x2 kids-app-catalog grid approved 2026-12-31 (user: "aprobado, haz todo"); physical-device checklist in §6 pending user verification | Previous: Implemented automated gates green (2026-12-30) | Approved (2026-12-30, user: "apruebo, ejecuta todo") | Milestone: H9 | Spec: `docs/features/004-h9-logo-favicon/spec.md`

## 1. Architecture & Implementation Order

```text
scripts/lib/logo-geometry.mjs (single source of truth)
  ├─→ scripts/generate-icons.mjs → public/* (static assets + manifest) → index.html <head> references
  └─→ src/components/AppLogo.tsx (inline SVG, geometry parity tested)
        ├─→ src/components/Hub.tsx
        └─→ src/apps/coloring/pages/ColoringHubPage.tsx
```

Order: T9.1 (geometry + encoders + generator + unit tests) → T9.2 (run generator; static `public/` assets) → T9.3 (`index.html` head + `AppLogo` + placements + contract/component tests) → T9.4 (full gates + invariant greps) → T9.5 (docs-sync + manual checklist handoff).

## 2. Geometry & Hex Contract

`viewBox = '0 0 64 64'`, bold primitives for 16×16 legibility (no `<text>`, no font/emoji):

1. Tile `<rect>`: rounded `x=2 y=2 width=60 height=60 rx=16` for `favicon.svg`, `favicon-*.png`, `icon-192.png`, `icon-512.png`; **full-bleed `0 0 64 64` `rx=0` opaque** for `apple-touch-icon.png` and maskable PNGs (iOS rounds corners itself; pre-rounded corners or alpha < 255 cause dark/transparent corner artifacts).
2–5. 2x2 kids-app-catalog grid of rounded `<rect>` tiles (14×14, `rx=4`, 4px gap, centered): top-left `x=16 y=16 #3fb1ea` (sky), top-right `x=34 y=16 #e5a323` (amber), bottom-left `x=16 y=34 #47be8b` (mint), bottom-right `x=34 y=34 #ffffff` (paper-sheet).

`oklchToHex(L, C, h)` uses Björn Ottosson OKLab→linear sRGB matrix, channel clamp and sRGB gamma. Computed constants: `--paper #fbf4e4`, `--paper-sheet #ffffff`, `--graphite #20202d`, `--crayon-vermilion #d02010`, `--crayon-amber #e5a323`, `--crayon-mint #47be8b`, `--crayon-sky #3fb1ea`.

Curve single source: cubic-bezier polygon sampler feeds both SVG `d` strings and the software rasterizer; analytic coverage for rect/circle/polygon with 4× supersampling AA and source-over alpha compositing (opaque compositing mode for Apple/maskable). `encodePngRgba` builds IHDR (8-bit RGBA color type 6, non-interlaced), filter-0 scanlines, single `deflateSync` IDAT, IEND with CRC32 table. `buildIco` writes ICONDIR + 3 ICONDIRENTRY records (16/32/48, planes=1, bitCount=32, size+offset) embedding PNG frames. `logoSvgMarkup({ fullBleed, monochrome })` produces standalone SVG; `safari-pinned-tab.svg` uses `monochrome: '#000000'` silhouette tinted by `mask-icon color="#d02010"`.

## 3. Static Asset Matrix (all in `public/`, created by generator)

| File | Size | Background | Safe zone / purpose |
|---|---|---|---|
| `favicon.svg` | vector | rounded `#d02010` | `sizes="any"` modern browsers |
| `safari-pinned-tab.svg` | vector | `#000000` silhouette | macOS Safari pinned tab, tinted `#d02010` |
| `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png` | 16/32/48 RGBA | rounded `#d02010` | 16/32 linked; 48 retina fallback |
| `favicon.ico` | 16+32+48 PNG-in-ICO | rounded `#d02010` | Safari macOS / legacy browsers / root probe |
| `apple-touch-icon.png` | 180×180 RGBA, **alpha 255 all pixels** | full-bleed opaque `#d02010` | foreground central ~78–80%; iOS rounded mask |
| `icon-192.png`, `icon-512.png` | 192/512 RGBA | rounded `#d02010` | manifest `purpose: "any"` |
| `icon-maskable-192.png`, `icon-maskable-512.png` | 192/512 RGBA, **alpha 255 all pixels** | full-bleed opaque `#d02010` | key art within central circle radius ≤36% of width, `purpose: "maskable"` |
| `site.webmanifest` | JSON | — | `display: "browser"`, `background_color: "#fbf4e4"`, `theme_color: "#fbf4e4"` (matching meta), every PNG listed with exact `sizes`/`purpose` |

`package.json` gains only `"generate:icons": "node scripts/generate-icons.mjs"` — zero new dependencies, no new binaries. Generated files live in `public/` so `vite build` copies them to `dist/` and dev serves them at 200 with no extra step.

## 4. `index.html` Head Contract

Replace line 5 with (order as listed in spec US-2): `/favicon.ico`, PNG 16/32, `favicon.svg` `sizes="any"`, `mask-icon` `color="#d02010"`, `apple-touch-icon` `sizes="180x180"`, `manifest`, `<meta name="theme-color" content="#fbf4e4">`, `<meta name="apple-mobile-web-app-title" content="Geduma Kids">`.

Rationale: SVG for Chrome/Edge/Firefox/modern Safari; PNG 16/32 + root `/favicon.ico` for older Safari/Chromium/Firefox, bookmarks and automatic `/favicon.ico` probes; 180×180 opaque PNG for iOS/iPadOS Add to Home Screen and favorites fallback; manifest + 192/512 for Android Chrome; `mask-icon` for macOS Safari pinned tabs. Never add `apple-mobile-web-app-capable`, service worker, or touch viewport/title.

## 5. In-App Component & CSS

`AppLogo.tsx` props `{ size?: number; className?: string }`, default `size = 44`, inline `<svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">` with exact `public/favicon.svg` geometry/hex fills; `AppLogo.css` sets `display: block; flex-shrink: 0` (no role/alt, non-interactive). `Hub.tsx` places `<AppLogo size={44} className="hub-logo" />` immediately before `<h1 className="hub-title">`; `ColoringHubPage.tsx` places `<AppLogo size={44} className="coloring-hub-logo" />` immediately before the existing heading `<div>` (no `<a>`, heading text untouched). `Hub.css` / `ColoringHubPage.css` add `min-width: 0` on title text wrapper/h1 and narrow-screen sizing (~40px under small viewport if needed, via CSS class not JS) so 320px viewports never overflow and es↔en toggle changes no logo dimensions. `ColoringDrawingPage` untouched.

## 6. Verification Checkpoints

- **Gate A (after T9.1):** `npm run test --` geometry/encoder unit tests (oklchToHex `#ffffff`/`#000000`, PNG signature/IHDR/filter-0 decode, ICO header offsets/count, SVG no `<text>`), `npm run lint`.
- **Gate B (after T9.2):** generated `public/` inventory, binary alpha/IHDR assertions, manifest parse.
- **Gate C (after T9.3):** head contract test (viewport/title byte-identical, all links exist in `public/`, exactly one SVG icon, hex `theme-color`, no `apple-mobile-web-app-capable`), `AppLogo` parity + placement tests, all existing tests (≥104 passed, 3 pre-existing skips).
- **Gate D (after T9.4):** `npm run build` + `dist/` asset presence (`favicon.ico`, `favicon.svg`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest`), `npm run test`, `npm run lint` (0 errors, 0 new warnings; `oxlint` covers `.mjs`), `npm run validate:svg` (80/80; regenerating `contact-sheet.svg` expected), greps: 0 `gallery`, `touch-action: none` only `.canvas-wrap`/`.paint-canvas`, 0 `45dvh`.
- **Manual physical-device checklist (user verifies; agent MUST NOT self-certify):**
  1. iOS/iPadOS Safari tab + favorites icon; Share → Add to Home Screen: clean rounded corners, no dark halo, unclipped brush/palette, label `Geduma Kids`. Re-add shortcut after any icon change (iOS caches at add time).
  2. Android Chrome tab icon + Add to Home screen / install icon; verify both circle and squircle/teardrop launchers do not clip key art.
  3. macOS Safari tab + pinned tab (`mask-icon` tinted vermilion).
  4. Desktop Chrome/Edge/Firefox tabs at 100% and 200% DPI, 16×16 legibility.
  5. Hard-refresh / cache-disabled fresh tab (browsers cache favicons aggressively).

## 7. Risks & Mitigations

- **16×16 muddiness:** keep ≤7 bold primitives, omit thumb hole if it hurts legibility; verify via rasterized 16×16 inspection.
- **iOS corner artifacts / clipping:** full-bleed opaque 180×180, foreground ~78–80% safe zone, alpha 255 proven by binary test.
- **Geometry drift between SVG and React:** shared constants + parity test on rendered `path d` and `circle` attributes vs `public/favicon.svg`.
- **No image libraries:** pure Node ESM PNG/ICO encoders with CRC32 + zlib; decoded by tests, no external binaries.

## 8. Docs-Sync

T9.5 checks `README.md`/`CHANGELOG.md` for stale facts (missing favicon/logo statements) and updates only if needed; `plan.md` approval is recorded by the orchestrator before code starts, and after T9.4 green gates T9.5 sets `spec.md`, `plan.md` and `tasks.md` Status to Implemented (automated gates green, date) preserving the approval record and leaving the physical-device checklist pending user. No git operations.
