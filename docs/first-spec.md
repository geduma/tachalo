# Kids Library - Specification

Status: Final v1.1 (Ready for Agent Handoff) | Verdict: Validate first | Last updated: 2026-12-27

## Changelog
- v0.1: Initial intake (zero-backend kids app hub + coloring mini-app).
- v0.2: Brand/domain, bilingual i18n, 10 categories, 80 drawings, dual coloring modes, floating menu, gallery + PNG export.
- v1.0: Stack, SVG batching, capped gallery, portrait/landscape.
- v1.1: Closed canvas, persistence, UI and SVG decisions; added the 80-drawing catalog, draft autosave, child-test gate and agent working rules; offline moved to Later; requirement and milestone IDs separated.

## 1. Overview
**Kids Library** (`kids.geduma.com`, UI title **Kids**) is a frontend-only, zero-backend hub of ad-free, paywall-free mini-apps for young children (first user: a 4-year-old). The launch mini-app is a mobile-first **Coloring Studio**: 10 categories, 80 original vector SVGs, freehand coloring (default) and magic fill, bilingual UI (`es` default, `en`), local gallery and PNG download.

## 2. Problem and Goals
- **Problem:** Parents struggle to find safe, age-appropriate web games without ads, trials, subscriptions or accidental purchases.
- **Goals:** A static hub with near-zero running cost and modular mini-apps; a coloring app with 80 drawings usable daily on phone and tablet.
- **Non-goals:** Accounts, cloud sync, backend, monetization, ads, analytics, third-party content, games for older audiences.

## 3. Users and Use Cases
- **Child (3–6):** Big touch targets, instant feedback, no reading needed, forgiving tools.
- **Parent:** Safe, fast, no sign-up.
- **UC-01** Open hub, choose language, pick app.
- **UC-02** Pick category, then drawing.
- **UC-03** Color freehand (default).
- **UC-04** Color with Magic Fill.
- **UC-05** Save to gallery or download PNG.

## 4. Viability and Market
| Dimension | Score | Note |
|---|---|---|
| Problem severity | 4 | Ads and paywalls frustrate parents |
| Market size | 4 | Broad preschool demand |
| Competitive position | 3 | Many free coloring sites exist |
| Willingness to pay | 2 | Free by design |
| Feasibility | 4 | Static; SVGs are the main effort |
| Distribution | 3 | Shared by URL |
| Unit economics | 5 | No backend cost |
| Time to validation | 5 | Testable at home early |

- **Average:** 3.75/5. **Verdict:** Validate first (see gate in §15).
- **Alternatives:** Commercial apps (trials, upsells) and ad-supported coloring sites (cluttered).
- **Gap:** Ad-free, account-free, touch-first, bilingual.
- **Kill assumption:** A 4-year-old can use the floating menu and switch tools without constant help or accidental loss of work.

## 5. Scope
### MVP
- **REQ-01 Hub:** Responsive grid from a registry (`src/config/apps.ts`), coloring card plus optional "Coming Soon" cards, `ES`/`EN` switch.
- **REQ-02 i18n:** All UI strings in `src/i18n/es.ts` and `en.ts`. `es` is the default. `en.ts` is typed against `es.ts`, so a missing key fails the build; runtime falls back to `es`. Language persists.
- **REQ-03 Browser:** 10 categories, 8 drawings each (§9), localized titles, large cards, lazy-loaded per category. Drawings not yet produced show a disabled placeholder.
- **REQ-04 Freehand:** `Pencil`, `Brush`, `Spray`, each in `S`/`M`/`L`. Opens with Brush, `M`, `#EF4444`.
- **REQ-05 Magic Fill:** Tap a closed region to fill it without painting over lines.
- **REQ-06 Menus:**
  - Always visible: `Back`, `Undo`, `Eraser`, `Clear All`, `Brushes & Colors`, `Save/Download`. Bottom bar in portrait, side bar in landscape.
  - `Brushes & Colors` popover: tool, size, color. Closing it leaves at least 85% of viewport height to the canvas in portrait.
- **REQ-07 Safety:** `Clear All` needs confirmation through two large icon buttons.
- **REQ-08 Undo:** At least 20 steps, covering strokes, fills, eraser and Clear All.
- **REQ-09 Persistence:** Draft autosave and local gallery (§7).
- **REQ-10 Export:** Download a PNG with white background, colors and outlines.

### Later
- PWA / offline use, sound effects, print view, more mini-apps.

### Out of Scope
- Backend, database, logins, cloud gallery, ads, monetization.

## 6. Canvas Behavior
- Two layers: paint `<canvas>` (1024x1024 internal) with the SVG line art on top (`pointer-events: none`).
- Square canvas scales to fit. Rotating or resizing never resets or distorts the artwork.
- One active pointer at a time; ignore palm and extra fingers. `touch-action: none`, no page scroll or zoom on the canvas.
- **Magic Fill:** Rasterize the SVG to an offscreen mask and flood-fill bounded by it, then expand the fill 2 px under the line to avoid halos. A tap on a line does nothing.
- **Eraser** affects the paint layer only.
- **Undo** stores changed rectangles, not 20 full-canvas copies.

## 7. Persistence
- All keys are prefixed `geduma_kids_`.
- **Draft:** The current paint layer and `drawingId` are saved after each stroke or fill. `Back` and reload lose nothing. Reopening that drawing restores it (undo history is not restored).
- Opening a different drawing while a painted draft exists first saves that draft to the gallery. Clear All also clears the draft.
- **Gallery:** Key `geduma_kids_coloring_gallery_v1`. Flattened JPEG, 768 px, quality 0.8. View, download, delete (with confirmation); no editing.
- Cap 20. Saving the 21st removes the oldest.
- On quota or corrupted data: never crash, keep the on-screen artwork and show a localized message with an icon.

## 8. User Flows
1. **Language:** Tap `ES | EN`; UI updates instantly and persists.
2. **Coloring:** Hub → Coloring → Category → Drawing → paint → open popover to change tool/size/color → Save or Download.
3. **Clear:** `Clear All` → Cancel or Confirm.

## 9. Drawing Catalog
ID format: `<category-id>-<slug>`. Entries are `slug: Español / English`. All are original designs; no brands or known characters.

| Category ID (es / en) | Drawings |
|---|---|
| `animals` (Animales / Animals) | `cat`: Gato / Cat · `dog`: Perro / Dog · `elephant`: Elefante / Elephant · `lion`: León / Lion · `rabbit`: Conejo / Rabbit · `turtle`: Tortuga / Turtle · `butterfly`: Mariposa / Butterfly · `cow`: Vaca / Cow |
| `vehicles` (Vehículos / Vehicles) | `car`: Carro / Car · `bus`: Bus / Bus · `truck`: Camión / Truck · `airplane`: Avión / Airplane · `boat`: Barco / Boat · `train`: Tren / Train · `bicycle`: Bicicleta / Bicycle · `rocket`: Cohete / Rocket |
| `nature` (Naturaleza / Nature) | `tree`: Árbol / Tree · `flower`: Flor / Flower · `sun`: Sol / Sun · `rainbow`: Arcoíris / Rainbow · `mushroom`: Hongo / Mushroom · `leaf`: Hoja / Leaf · `cloud`: Nube con lluvia / Rain cloud · `cactus`: Cactus / Cactus |
| `produce` (Frutas y verduras / Fruits & Vegetables) | `apple`: Manzana / Apple · `banana`: Banano / Banana · `strawberry`: Fresa / Strawberry · `watermelon`: Sandía / Watermelon · `pineapple`: Piña / Pineapple · `carrot`: Zanahoria / Carrot · `broccoli`: Brócoli / Broccoli · `corn`: Mazorca / Corn |
| `toys` (Juguetes / Toys) | `ball`: Pelota / Ball · `teddy`: Oso de peluche / Teddy bear · `kite`: Cometa / Kite · `blocks`: Bloques / Blocks · `robot`: Robot / Robot · `drum`: Tambor / Drum · `top`: Trompo / Spinning top · `duck`: Patito de hule / Rubber duck |
| `landscapes` (Paisajes / Landscapes) | `beach`: Playa / Beach · `mountains`: Montañas / Mountains · `farm`: Granja / Farm · `city`: Ciudad / City · `forest`: Bosque / Forest · `desert`: Desierto / Desert · `space`: Espacio / Space · `park`: Parque / Park |
| `characters` (Profesiones y personajes / Professions & Characters) | `firefighter`: Bombero / Firefighter · `doctor`: Doctora / Doctor · `astronaut`: Astronauta / Astronaut · `chef`: Chef / Chef · `police`: Policía / Police officer · `farmer`: Granjero / Farmer · `princess`: Princesa / Princess · `pirate`: Pirata / Pirate |
| `food` (Comida divertida / Fun Food) | `icecream`: Helado / Ice cream · `pizza`: Pizza / Pizza · `cupcake`: Ponqué / Cupcake · `burger`: Hamburguesa / Burger · `donut`: Dona / Donut · `popsicle`: Paleta / Popsicle · `cake`: Pastel / Cake · `popcorn`: Crispetas / Popcorn |
| `ocean` (Mar y océano / Sea & Ocean) | `fish`: Pez / Fish · `whale`: Ballena / Whale · `dolphin`: Delfín / Dolphin · `octopus`: Pulpo / Octopus · `crab`: Cangrejo / Crab · `starfish`: Estrella de mar / Starfish · `seahorse`: Caballito de mar / Seahorse · `shark`: Tiburón / Shark |
| `shapes` (Formas y números / Shapes & Numbers) | `circle`: Círculo / Circle · `square`: Cuadrado / Square · `triangle`: Triángulo / Triangle · `star`: Estrella / Star · `heart`: Corazón / Heart · `one`: Número 1 / Number 1 · `two`: Número 2 / Number 2 · `three`: Número 3 / Number 3 |

## 10. SVG Contract
- `viewBox="0 0 512 512"`, stroke `#111827`, width 8–10, margin 24, max 8 KB.
- `fill="none"` everywhere except small black details (e.g. eyes). No white fills.
- 5–15 large closed regions, excluding the background. Simple shapes (the `shapes` category) add inner decorations to reach 5.
- No `<text>`, gradients, images, scripts or external references. Numbers are drawn as outlines.
- `npm run validate:svg` checks these rules (region count and leaks on the rasterized mask) and builds a contact sheet for human approval.

## 11. UI
- Palette: `#EF4444 #F97316 #FACC15 #84CC16 #16A34A #14B8A6 #38BDF8 #2563EB #7C3AED #EC4899 #F9A8D4 #92400E #FBCFA4 #9CA3AF #111827 #FFFFFF`
- Buttons at least 44×44 px, well spaced, high-contrast icons with short labels.

## 12. Technical
- React + TypeScript + Vite, React Router, CSS puro (sin frameworks de utilidad), no state library.
- Vitest for flood fill, undo and gallery.
- Deploy: Cloudflare Pages at `kids.geduma.com`; deep links must survive reload.
- Structure: `src/apps/<app-slug>/`; SVGs in `src/apps/coloring/drawings/<category-id>/<drawing-id>.svg`.
- Data model:
  - `AppRegistryItem { id, slug, titleKey, descriptionKey, icon, route, status: 'live' | 'coming_soon' }`
  - `ColoringCategory { id, titleKey, icon, drawings }`
  - `ColoringDrawing { id, categoryId, titleKey, svgPath }`
  - `SavedArtwork { id, drawingId, dataUrl, createdAt }`
  - `Draft { drawingId, dataUrl, updatedAt }`

## 13. Non-Functional Requirements
- Hub loads in under 1.5 s on 4G; 60 FPS strokes on mid-range phones.
- Latest Chrome, Safari and Edge on iOS, Android and desktop.
- No cookies, trackers or external data transmission.
- No mixed-language screens.

## 14. Success and Risks
- **Primary metric:** A 4-year-old colors and saves a drawing without broken UI or accidental loss.
- **Supporting:** No console errors; saving past 20 works.
- **Flood fill leaks:** SVG contract and validator.
- **Storage quota:** Compression, cap, error handling.
- **Accidental touches:** Spacing, confirmation, autosave.
- **SVG quality:** Small batches with human approval.
- **Confusing menu:** Replace it with a persistent color strip and tool row.

## 15. Build Plan
| ID | Scope | Done when |
|---|---|---|
| H1 | Scaffold, hub, registry, i18n | Language persists; build passes |
| H2 | Routes, 10 categories, catalog data, placeholders | Navigation works in both orientations |
| H3 | Canvas engine, menus, fill, undo; reference SVGs `animals-cat` and `vehicles-car`; validator | Freehand and fill pass on a real phone |
| H4 | Draft, gallery, PNG export | Work survives reload; PNG shows colors and lines |
| **Gate** | Child test on phone and tablet (run by the human) | After one demo, the child colors, switches tool and saves without losing work. **Do not start H5 without written approval** |
| H5 | Animals, vehicles (remaining 14) | Validator passes and human approves |
| H6 | Nature, produce (16) | Same |
| H7 | Toys, landscapes (16) | Same |
| H8 | Characters, food (16) | Same |
| H9 | Ocean, shapes (16) | Same |
| H10 | QA, touch polish, deploy checklist | No console errors; 80 drawings; production build deploys |

## 16. Agent Instructions
- Work one milestone per session.
- Start by reading this spec and `PROGRESS.md`; read only the files the milestone needs.
- Close each milestone with passing build and tests (plus `validate:svg` from H3), a commit and an updated `PROGRESS.md` (done, pending, decisions).
- After 2 failed attempts at the same error, stop and ask.
- Ask before changing the stack, scope or drawing count. No backend, ad/tracking scripts or CDNs requiring keys.

## 17. Open Questions
None.