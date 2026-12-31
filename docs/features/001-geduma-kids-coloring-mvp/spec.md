# Geduma Kids Library — Coloring Studio MVP (H1–H4)

Status: Draft for approval | Source: docs/first-spec.md (Final v1.1, 2026-12-27)

## Context
Geduma Kids Library (`kids.geduma.com`, UI title "Geduma Kids") is a frontend-only, zero-backend hub of ad-free, paywall-free mini-apps for young children (first user: a 4-year-old). The launch mini-app is a mobile-first Coloring Studio: 10 categories, 80 original vector SVGs, freehand coloring (default) and magic fill, bilingual UI (es default, en), local gallery and PNG download.

Stack: React + TypeScript + Vite + Tailwind CSS, React Router, Vitest. No state library. Deploy: Cloudflare Pages at kids.geduma.com; deep links survive reload.

SVGs live in `src/apps/coloring/drawings/<category-id>/<drawing-id>.svg`.

## Non-goals
Accounts, cloud sync, backend, monetization, ads, analytics, third-party content, PWA/offline, sound, print, games for older audiences. No CDNs requiring keys, no tracking, no cookies.

## Scope (MVP, H1–H4 only)
- H1: Scaffold, hub, app registry, i18n (es/en).
- H2: Routes, 10 categories, catalog data, drawing placeholders.
- H3: Canvas engine, floating menus, freehand, magic fill, undo (20 steps); reference SVGs animals-cat and vehicles-car; `npm run validate:svg`.
- H4: Draft autosave, local gallery (max 20, JPEG 768 px, q0.8), PNG export, Clear All double confirmation.

The 78 remaining SVGs are produced post-MVP (H5–H9) and are out of scope here.

## User stories and acceptance criteria

US-01 Language switch — Given the hub in Spanish, when the user taps ES | EN to English, then the UI switches instantly and the choice persists on reload.

US-02 Pick a drawing — Given the hub, when the user chooses a category then a drawing, then the coloring screen loads that drawing's SVG in portrait or landscape.

US-03 Freehand coloring — Given a loaded drawing with Brush / M / #EF4444, when the user drags one finger on the canvas, then a stroke appears and the page does not scroll or zoom.

US-04 Magic Fill — Given a drawing with closed regions, when the user taps inside a region, then it fills without painting over the line art; a tap on a line does nothing.

US-05 Undo — Given painted strokes/fills/eraser marks, when the user taps Undo up to 20 times, then each action reverses in order.

US-06 Clear All — Given artwork, when the user taps Clear All then confirms twice on two large icon buttons, then the canvas is empty.

US-07 Save to gallery — Given a painted drawing, when the user taps Save, then the artwork (JPEG 768 px, q0.8) appears in the local gallery; saving the 21st removes the oldest.

US-08 PNG export — Given artwork, when the user taps Download, then a PNG downloads with white background, colors and outlines.

US-09 Draft autosave — Given a painted drawing, when the user reloads the page, then the draft restores with the same drawingId (undo history is not restored).

US-10 i18n build safety — Given a key missing in src/i18n/en.ts, then `npm run build` fails.

## Open questions
None (per §17 of first-spec.md).
