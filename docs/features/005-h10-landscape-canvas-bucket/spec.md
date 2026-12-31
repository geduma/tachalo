# Spec: H10 - Landscape 16:9 Canvas & Working Paint Bucket

Status: Implemented — automated gates green (2026-12-31); approved 2026-12-31 (user: "aprobado, haz todo"); physical-device checklist in plan.md pending user verification

## Context
Milestone H10 fixes two blocking H8 issues in the coloring drawing page (`src/apps/coloring/pages/ColoringDrawingPage.tsx`) and makes the canvas use landscape space on phones/tablets.

- **User/problem:** Kids cannot fill areas with the bucket (it never paints) and cannot tell which color the bucket will pour. On landscape phones the drawing canvas is a small centered square with large dead margins.
- **Why now:** H8 shipped bucket UI and H9 is concurrently implementing logo work; H10 must land as a focused, verifiable fix without touching H9 files.

## Non-goals
- No changes to the 80 drawing SVGs, `scripts/validate-svg.js` logic, category/drawing card components (`CategoryCard`/`DrawingCard` stay arrow-free), or `flattenArtwork` implementation.
- No `PaintEngine` stroke-tool behavior changes (`brush`/`pencil`/`spray`) except the alpha-aware `isMaskLine` and `fill()` edge clamp required for correctness.
- No change to `PaintEngine` default constructor size (`CANVAS_SIZE = 1024` default remains for existing tests/callers).
- No island pill button count/order change (still 7 actions, 44x44px), no logo on drawing page, no `position: fixed` additions (`ColoringDrawingPage.css` keeps exactly 1 `position: fixed` total: none added; existing overlays remain absolute), no `touch-action: none` outside `.canvas-wrap` and `.paint-canvas`.
- No `45dvh`, no `68vh`, no `gallery`, no `›`, no viewport meta changes, no `npm install`/new deps, no git commands.
- No edits to H9-owned files: `AppLogo*`, `Hub*`, `ColoringHubPage*`, `public/*`, `scripts/*logo*`, `package.json`, `index.html`.

## File ownership / concurrency (H9 running concurrently)
H10 writes only:
- `docs/features/005-h10-landscape-canvas-bucket/spec.md`
- `docs/features/005-h10-landscape-canvas-bucket/plan.md`
- `docs/features/005-h10-landscape-canvas-bucket/tasks.md`

H10 code phase (after approval, after H9 code phase finishes) is limited to: `src/apps/coloring/pages/ColoringDrawingPage.tsx`, `src/apps/coloring/pages/ColoringDrawingPage.css`, `src/apps/coloring/pages/ColoringDrawingPage.test.tsx`, `src/apps/coloring/canvas/engine.ts`, `src/apps/coloring/canvas/engine.test.ts`, `src/apps/coloring/canvas/coordinates.ts`, `src/apps/coloring/canvas/coordinates.test.ts`, `src/apps/coloring/canvas/dimensions.ts` (new), `src/i18n/es.ts`, `src/i18n/en.ts`, and `docs/features/005-h10-landscape-canvas-bucket/*` status sync. No overlap with H9.

## User stories

### US-1 - Bucket fills on real transparent masks
As a kid, I can tap an area with the bucket and it fills that area with the selected color.

Acceptance:
- Given a drawing mask rasterized with `clearRect` (transparent background, `alpha = 0`) and black SVG lines (`#111827`, `rgba(17,24,39,255)`), When the user taps a non-line pixel, Then `PaintEngine.fill()` returns `{ ok: true, ... }`, paints connected non-line pixels with the selected color, and does not leak across mask lines.
- Given a tap on a mask line pixel (`alpha >= 128` and dark RGB), When fill runs, Then it returns `{ ok: false, rect: null }` and changes nothing.
- Given `fill()` receives `x/y` at canvas edge (including `internalWidth`/`internalHeight` max), When computing `start`, Then coordinates are clamped to `[0,width-1]/[0,height-1]` and no row-wrap occurs.
- Given the real page with an unmocked `PaintEngine.fill`, When bucket is active and the user taps inside a closed shape, Then Undo becomes enabled and the painted pixels contain the selected color (regression guard for transparent-mask bug).

### US-2 - Bucket color is visible and editable
As a kid, I can see which color the bucket will pour and change it before/while using bucket.

Acceptance:
- Given the tray is open, When the user sees tool controls, Then a 4th tool button labeled `Bote` (es) / `Bucket` (en) appears after Spray with the same toggle semantics as the island bucket button (`aria-pressed={bucketMode}`, toggles bucket, clears eraser/clear-confirm, does not close tray).
- Given bucket or eraser mode is active, When tray tool buttons render, Then Pencil/Brush/Spray are not active (`aria-pressed=false`, no active class) and only the active mode button is active.
- Given bucket mode is active, When tray renders size controls, Then S/M/L are disabled (`disabled=true`, visually dimmed, fixed 44x44 slots) and clicking them does not change mode; when bucket is off, sizes work as before.
- Given bucket mode is active and user taps a color swatch, Then `bucketMode` remains active, selected color updates, and the next fill uses the new color.
- Given a selected bucket color, When island and tray bucket icons render, Then the droplet path (`className="coloring-bucket-drop"`) shows that color fill (`fill=#rrggbb` lowercase) with dark stroke (`#20202d`, width 1.5) so it is legible on white and active vermilion backgrounds.

### US-3 - Landscape 16:9 canvas uses available space
As a kid on a landscape phone/tablet, I get a wide drawing sheet that is easy to paint.

Acceptance:
- Given the drawing page layout, When rendered on landscape, Then `.canvas-wrap` uses aspect ratio `16 / 9` and `@supports (width: 1cqw)` sizing `width: min(100cqw, calc(100cqh * 16 / 9)); height: min(100cqh, calc(100cqw * 9 / 16));` (container is `.coloring-stage` with `container-type: size`; cqw/cqh exclude stage padding-bottom clearance of `calc(58px + env(safe-area-inset-bottom))`).
- Given internal canvas is `1280x720`, When SVG line art is displayed, Then `.line-art` is centered as a 1:1 square overlay (`top:0; left:50%; height:100%; width:auto; aspect-ratio:1/1; transform:translateX(-50%)`) matching the mask square and never stretched.
- Given the SVG mask has `viewBox="0 0 512 512"` and no intrinsic width/height attributes, When mask is rasterized, Then page creates `CANVAS_WIDTH x CANVAS_HEIGHT` offscreen canvas, sets `img.width=ARTWORK_SIZE; img.height=ARTWORK_SIZE` before `src`, attaches `onload/onerror` before `src`, guards stale effect with `cancelled`, clears then draws whole image with 5-arg `drawImage(img, ARTWORK_OFFSET_X, 0, ARTWORK_SIZE, ARTWORK_SIZE)`, and stores `getImageData(0,0,CANVAS_WIDTH,CANVAS_HEIGHT)`. Side margins remain transparent (`alpha=0`) and therefore fillable.
- Given a legacy `1024x1024` draft PNG, When reopening drawing, Then draft is drawn centered into `720x720` (`ARTWORK_OFFSET_X,0,ARTWORK_SIZE,ARTWORK_SIZE`) over white paper (`1280x720`) so prior coloring aligns under line art and side bands stay white; current `1280x720` drafts restore 1:1.
- Given download action, When user taps Download PNG, Then `flattenArtwork(paint, maskRef.current, CANVAS_WIDTH, CANVAS_HEIGHT, 'image/png')` is used and output is 1280x720.

### US-4 - Coordinates map correctly for 16:9 and rotated mode
As a user in portrait-rotated workspace, taps/strokes land where expected.

Acceptance:
- Given `clientToCanvasPoint(clientX,clientY,rect,rotated,internalWidth=1024,internalHeight=internalWidth)`, When called with existing 4/5-arg cases, Then behavior is unchanged (default height equals width).
- Given unrotated 16:9 rect `{left:0,top:0,width:640,height:360}` and internal `1280x720`, When mapping corners/center, Then `(0,0)->(0,0)`, `(640,360)->(1280,720)`, `(320,180)->(640,360)`.
- Given rotated 16:9 rect `{left:0,top:0,width:360,height:640}` (bounding box where `rect.height` is local width and `rect.width` is local height) and internal `1280x720`, Then mapping uses existing formula with width/height denominators and returns corners/center within/at `0..1280 x 0..720` with correct handedness.

## Functional requirements
- **F-1 Dimensions module:** add `src/apps/coloring/canvas/dimensions.ts` exporting `CANVAS_WIDTH=1280`, `CANVAS_HEIGHT=720`, `ARTWORK_SIZE=720`, `ARTWORK_OFFSET_X=280`, and a 16:9 aspect-ratio export (`CANVAS_ASPECT_RATIO`).
- **F-2 Coordinates:** update `clientToCanvasPoint` signature to `(clientX, clientY, rect, rotated, internalWidth = 1024, internalHeight = internalWidth)`; use `internalWidth` for x clamp/scale and `internalHeight` for y clamp/scale.
- **F-3 Engine alpha + clamp:** in `isMaskLine` return false when `data[offset+3] < 128`; otherwise line when dark RGB (`r<128 && g<128 && b<128`). In `fill()`, clamp rounded `x/y` to canvas bounds before `start` index.
- **F-4 Page wiring:** use dimensions constants for engine/canvas/mask/draft/flatten/toInternal; keep `PaintEngine` default unchanged. Mask effect and draft restore attach handlers before `src`, handle stale/cancelled runs, and use 5-arg centered `drawImage` for artwork.
- **F-5 Bucket UX:** add `coloring.canvas.bucketShort` (`es: 'Bote'`, `en: 'Bucket'`) in i18n; tray has 4th Bote tool button; tool active state excludes bucket/eraser; sizes disabled in bucket mode with disabled CSS; bucket droplet path colored in island and tray icon.
- **F-6 CSS layout:** `.canvas-wrap` becomes 16:9 (base + cqw/cqh min formulas), `.line-art` becomes centered 1:1 overlay, tray width 532px and tool buttons fixed 72px slots to fit 4 tools + 3 sizes + collapse in one row.

## Edge cases / risks
- jsdom does not fully implement canvas/image decode; tests must follow existing mock patterns (`getContext` mock, `MaskImageStub`/`Image` onload microtask, `drawImage`/`getImageData` spies).
- Existing component tests that mock `PaintEngine.prototype.fill` remain valid for interaction wiring but H10 must add at least one real unmocked fill integration test using a transparent-background mask.
- `pointer capture` API may be absent in jsdom; follow existing test setup (`setPointerCapture`/`releasePointerCapture` spies in `beforeEach`).
- Draft restore must not throw on corrupt/size-mismatched decode paths; keep try/catch and no-crash behavior.

## Open questions
- None. User decisions are binding (16:9 1280x720, centered 1:1 art with paintable side bands, tray Bote button + colored droplet indicator, sequential code after H9).

## Assumptions
- [ASSUMPTION] `CANVAS_ASPECT_RATIO` is exported as string `'16 / 9'` for CSS/test readability; numeric ratio may be added only if needed by code.
- [ASSUMPTION] A small `toHexColor(color)` helper is local to `ColoringDrawingPage.tsx` (or colocated canvas util) using the same lowercase `#rrggbb` format as existing swatch hex computation.
- [ASSUMPTION] The i18n key is added as `coloring.canvas.bucketShort` in both `es.ts` and `en.ts`; `TranslationShape = typeof es` in `src/i18n/index.ts` requires no manual type edit.
- [ASSUMPTION] Existing H8 bucket tests that spy on `PaintEngine.prototype.fill` keep passing after adding optional defaulted `internalHeight`; they are intentionally retained and complemented by a real unmocked fill test.