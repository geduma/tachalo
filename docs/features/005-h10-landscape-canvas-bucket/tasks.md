# Tasks: H10 - Landscape 16:9 Canvas & Working Paint Bucket

Status: Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "aprobado, haz todo"); physical-device checklist in plan.md pending user verification

## Execution notes
- TDD order per task: add/update failing tests first (red), then implement (green), then refactor minimally.
- H10 code phase starts only after explicit user approval and after H9 code phase finishes (H9 runs concurrently now).
- No git commands. No build/test/lint/validate commands during this spec-only turn.

## Task T10.1 - Dimensions + 16:9 coordinate mapping
**Files:** `src/apps/coloring/canvas/dimensions.ts` (new), `src/apps/coloring/canvas/coordinates.ts`, `src/apps/coloring/canvas/coordinates.test.ts`

- [x] Add `dimensions.ts` exports: `CANVAS_WIDTH=1280`, `CANVAS_HEIGHT=720`, `ARTWORK_SIZE=720`, `ARTWORK_OFFSET_X=280`, `CANVAS_ASPECT_RATIO='16 / 9'`.
- [x] Update `clientToCanvasPoint` signature to `(clientX, clientY, rect, rotated, internalWidth = 1024, internalHeight = internalWidth)`.
- [x] Keep existing formula; use `internalWidth` for x denom/scale/clamp and `internalHeight` for y denom/scale/clamp.
- [x] Add tests (red then green): unrotated 16:9 rect `{left:0,top:0,width:640,height:360}` with `(1280,720)` maps `(0,0)->(0,0)`, `(640,360)->(1280,720)`, `(320,180)->(640,360)`.
- [x] Add rotated 16:9 rect `{left:0,top:0,width:360,height:640}` with `(1280,720)` and assert corners/center map to correct `0..1280 x 0..720` values per existing formula (explicit expected numbers computed in test).
- [x] Keep every existing coordinates test unchanged/passing (defaulted `internalHeight`).

**Verify:** `npm run test -- src/apps/coloring/canvas/coordinates.test.ts` (code phase).

## Task T10.2 - Engine bucket fix (alpha-aware mask + edge clamp) with TDD
**Files:** `src/apps/coloring/canvas/engine.ts`, `src/apps/coloring/canvas/engine.test.ts`

- [x] Add red regression tests using `transparentRingMask(w,h,x0,y0,x1,y1)` (`Uint8ClampedArray(w*h*4)` zeroed => transparent `rgba(0,0,0,0)`, ring pixels `rgba(17,24,39,255)`).
- [x] Case A: `new PaintEngine(1280,720)` fill inside ring returns `ok:true` and colors interior pixel exact RGB; exterior side-margin pixel (e.g. x=50, y=360 outside centered art region) remains white before fill and becomes fillable when tapped (proves transparent side bands are paintable).
- [x] Case B: tapping transparent background with no ring/lines (`alpha=0` everywhere) fills connected background (`ok:true`) - proves transparent background is not treated as line.
- [x] Case C: change color between taps recolors region (red fill then blue fill on same area; pixels become blue; undo restores red). Direct engine proof for "modify bucket color".
- [x] Case D: tapping line pixel (`a=255,r=17,g=24,b=39`) returns `ok:false`.
- [x] Case E: edge coordinates at/near bounds (`x==width` / `y==height`) do not crash or wrap into adjacent row.
- [x] Implement `isMaskLine` alpha-aware: `if (a < 128) return false; return r < 128 && g < 128 && b < 128;`.
- [x] Implement `fill()` x/y clamp to `[0,width-1]/[0,height-1]` before `start` index.
- [x] Keep existing `ringMask` opaque-white tests unchanged and green; keep `CANVAS_SIZE=1024` default constructor.

**Verify:** `npm run test -- src/apps/coloring/canvas/engine.test.ts`.

## Task T10.3 - 16:9 page wiring, mask/draft/flatten, CSS/layout
**Files:** `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/pages/ColoringDrawingPage.css`, `src/apps/coloring/pages/ColoringDrawingPage.test.tsx`

- [x] Wire `CANVAS_WIDTH/CANVAS_HEIGHT/ARTWORK_SIZE/ARTWORK_OFFSET_X` into engine creation, `<canvas width/height>`, `toInternal` (pass width+height), mask effect, draft restore, and `flattenArtwork` call.
- [x] Mask effect: offscreen 1280x720; `img.width=ARTWORK_SIZE; img.height=ARTWORK_SIZE`; set `onload/onerror` before `src`; `cancelled` guard; `clearRect`; `drawImage(img, ARTWORK_OFFSET_X, 0, ARTWORK_SIZE, ARTWORK_SIZE)`; `maskRef.current=getImageData(0,0,CANVAS_WIDTH,CANVAS_HEIGHT)`.
- [x] Draft restore: offscreen 1280x720 white-filled paper; `onload` before `src`; legacy 1024x1024 draws centered to `ARTWORK_OFFSET_X,0,ARTWORK_SIZE,ARTWORK_SIZE`; 1280x720 draws 1:1; restore to engine and visible canvas; no crash on decode/restore errors.
- [x] CSS: `.canvas-wrap` 16:9 + cqw/cqh `min(100cqw, calc(100cqh * 16 / 9))` / `min(100cqh, calc(100cqw * 9 / 16))`; `.line-art` centered 1:1 overlay with `left:50% transform translateX(-50%) aspect-ratio:1/1 width:auto height:100%` (no stretch).
- [x] Update intentional tests (red then green):
  - `canvasRectSpy()` default rect to `{left:0,top:0,width:640,height:360,...}` with optional rect arg; keep existing H8 mapped coords unchanged.
  - aspect-ratio assertion -> `16 / 9`; keep base `height: 100%`.
  - cqw/cqh assertion -> 16/9 formulas (replace `min(100cqw, 100cqh)`).
  - line-art CSS assertion includes `aspect-ratio: 1 / 1` and no stretched full-width rule.
  - flatten assertion -> `1280, 720`.
  - rotated pointer test uses rotated 16:9 rect `{left:0,top:0,width:360,height:640,...}` and 1280x720 expected ranges; update stale 1024 comment.
  - canvas element asserts `width=1280 height=720`.
  - mask drawImage spy asserts call includes `(img, 280, 0, 720, 720)` (when no draft).
  - legacy draft restore test: 1024x1024 image draws centered `(280,0,720,720)` on white-filled 1280x720 offscreen.
- [x] Keep island 7 actions/order and touch-action invariants unchanged.

**Verify:** `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`.

## Task T10.4 - Bucket UX: tray Bote button, states, colored drop, i18n
**Files:** `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/pages/ColoringDrawingPage.css`, `src/i18n/es.ts`, `src/i18n/en.ts`, `src/i18n/index.ts` (read-only type check), `src/apps/coloring/pages/ColoringDrawingPage.test.tsx`

- [x] Add i18n key `coloring.canvas.bucketShort`: es `Bote`, en `Bucket` (next to `bucket`). Confirm `TranslationShape = typeof es` picks it up (no index.ts edit expected).
- [x] Add 4th tray tool button after Spray: label/accessibility `Bote`/`Bucket` via i18n key; `aria-pressed={bucketMode}`; active class when bucket mode; onClick toggles bucket, sets eraser false, clearConfirm false; does not close tray. Renders bucket icon + text span; icon/text keeps accessible name `Bote`.
- [x] Change existing tool buttons active/pressed condition to `!bucketMode && !eraserMode && tool === toolName`.
- [x] Make sizes disabled when bucket mode: `disabled={bucketMode}` on S/M/L, add `.coloring-size-button:disabled` opacity/cursor style, keep 44x44 fixed slots.
- [x] Color swatch keeps bucket mode on selection (existing behavior) and updates selected color.
- [x] Add `bucketHex` (lowercase `#rrggbb`) derived from current color. On bucket droplet path in island and tray buttons add `className="coloring-bucket-drop" fill={bucketHex} stroke="#20202d" strokeWidth={1.5}`.
- [x] CSS tray layout: `.coloring-tray` width `532px`; `.coloring-tool-button` `width:72px; min-width:72px; padding:0 4px;` to fit 4 tools + 3 sizes + collapse in one row.
- [x] Update/add tests (red then green):
  - tray expansion test becomes 4 tools including `Bote` (distinct from island `Bote de pintura`).
  - H8 "sizes remain clickable..." renamed/updated to assert sizes disabled in bucket mode, clicking disabled `L` does not exit bucket mode, selecting Spray exits bucket and reenables sizes.
  - new tray bucket state test: Bote toggles, Pincel inactive when bucket/eraser active, tray stays open, swatch keeps bucket active and updates both drop fills.
  - real unmocked fill integration: transparent-background mask, bucket tap fills real pixels => Undo enabled and putImageData contains selected color; change swatch to `PALETTE[5]` while bucket active, tap again => pixels contain `PALETTE[5]` RGB and drop `fill` is `swatchHex(PALETTE[5])`.
  - i18n assertions for `bucketShort` es/en.

**Verify:** `npm run test -- src/apps/coloring/pages/ColoringDrawingPage.test.tsx`.

## Task T10.5 - Gates, invariant checks, docs sync, handoff
**Files:** `docs/features/005-h10-landscape-canvas-bucket/spec.md`, `docs/features/005-h10-landscape-canvas-bucket/plan.md`, `docs/features/005-h10-landscape-canvas-bucket/tasks.md` (status sync only after approval+implementation), touched code files from T10.1-T10.4.

- [x] Run gates: `npm run build`; `npm run test`; `npm run lint`; `npm run validate:svg`.
- [x] Confirm gate outcomes: build PASS; tests PASS with 0 failed and same 3 pre-existing `it.skipIf` skips in `storage.test.ts`; lint 0 errors and <=6 pre-existing warnings (0 new); SVG 80/80.
- [x] Run invariant greps: engine has alpha check (`data[offset + 3]` / `a < 128`); `ColoringDrawingPage.tsx` has no hardcoded `1024` canvas-dimension literal; CSS has no `45dvh`/`68vh`/`gallery`/`›`; `touch-action: none` only on `.canvas-wrap` and `.paint-canvas`; island still 7 actions in order.
- [x] Manual device checklist remains pending user confirmation (never self-certified).
- [x] After user approval and passing code/gates, update all three H10 docs `Status` to `Implemented (approved YYYY-MM-DD, gates passed)` preserving approval date; keep English-only.

**Verify:** command outputs captured in implementation handoff; docs synced.

## Dependencies / order
1. T10.1 (dimensions/coordinates) - foundation, no UI dependency.
2. T10.2 (engine alpha/clamp) - core bug fix, independent of UI but required for real-fill tests.
3. T10.3 (16:9 wiring + CSS + mask/draft/flatten) - depends on T10.1 constants and informs page tests.
4. T10.4 (bucket UX/i18n/tests including real unmocked fill integration) - depends on T10.2/T10.3.
5. T10.5 (full gates + docs sync/handoff) - last.

## Out of scope
- Any H9-owned files or H9 behavior changes.
- Any SVG asset/content edits.
- New dependencies, git operations, or manual-device self-certification.