// Geduma Kids Library — Curated 16-color paint palette (H7 US-2).
// Order is part of the product contract: red stays first and is the default.

import type { PaintColor } from './engine'

export const PALETTE: PaintColor[] = [
  { r: 239, g: 68, b: 68, a: 255 }, // #EF4444 red (default)
  { r: 249, g: 115, b: 22, a: 255 }, // #F97316 orange
  { r: 245, g: 158, b: 11, a: 255 }, // #F59E0B amber
  { r: 250, g: 204, b: 21, a: 255 }, // #FACC15 yellow
  { r: 132, g: 204, b: 22, a: 255 }, // #84CC16 lime
  { r: 34, g: 197, b: 94, a: 255 }, // #22C55E green
  { r: 20, g: 184, b: 166, a: 255 }, // #14B8A6 teal
  { r: 56, g: 189, b: 248, a: 255 }, // #38BDF8 sky blue
  { r: 59, g: 130, b: 246, a: 255 }, // #3B82F6 royal blue
  { r: 79, g: 70, b: 229, a: 255 }, // #4F46E5 indigo
  { r: 139, g: 92, b: 246, a: 255 }, // #8B5CF6 violet / purple
  { r: 236, g: 72, b: 153, a: 255 }, // #EC4899 pink
  { r: 146, g: 64, b: 14, a: 255 }, // #92400E brown
  { r: 255, g: 204, b: 153, a: 255 }, // #FFCC99 peach / skin tone
  { r: 156, g: 163, b: 175, a: 255 }, // #9CA3AF gray
  { r: 0, g: 0, b: 0, a: 255 }, // #000000 black
]

export const DEFAULT_COLOR: PaintColor = PALETTE[0]
