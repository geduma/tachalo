// Kids Library — Coloring module routes
//
// Coloring is the first module under src/apps/. Each category page is
// lazy-loaded so navigating to a category only loads its chunk.
// Future modules add their own route files here.

import { lazy } from 'react'

import ColoringHubPage from '../apps/coloring/pages/ColoringHubPage'

// Lazy-loaded per category view: the category page chunk is fetched on first
// navigation to any /coloring/:categoryId route.
const ColoringCategoryPage = lazy(() =>
  import('../apps/coloring/pages/ColoringCategoryPage'),
)
const ColoringDrawingPage = lazy(() =>
  import('../apps/coloring/pages/ColoringDrawingPage'),
)

export const coloringRoutes = [
  {
    path: 'coloring',
    element: <ColoringHubPage />,
  },
  {
    path: 'coloring/:categoryId',
    element: <ColoringCategoryPage />,
  },
  {
    path: 'coloring/:categoryId/:drawingId',
    element: <ColoringDrawingPage />,
  },
] as const
