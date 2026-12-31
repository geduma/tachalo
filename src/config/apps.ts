export type AppStatus = 'available' | 'coming-soon'

export interface AppRegistryItem {
  id: string
  slug: string
  titleKey: string
  descriptionKey: string
  icon: string
  route: string
  status: AppStatus
}

export const APPS: AppRegistryItem[] = [
  {
    id: 'coloring',
    slug: 'coloring',
    titleKey: 'hub.apps.coloring.title',
    descriptionKey: 'hub.apps.coloring.description',
    icon: '🎨',
    route: '/coloring',
    status: 'available',
  },
  {
    id: 'puzzles',
    slug: 'puzzles',
    titleKey: 'hub.apps.comingSoon.title',
    descriptionKey: 'hub.apps.comingSoon.description',
    icon: '🧩',
    route: '/coming-soon',
    status: 'coming-soon',
  },
  {
    id: 'stickers',
    slug: 'stickers',
    titleKey: 'hub.apps.comingSoon.title',
    descriptionKey: 'hub.apps.comingSoon.description',
    icon: '🏷️',
    route: '/coming-soon',
    status: 'coming-soon',
  },
  {
    id: 'memory',
    slug: 'memory',
    titleKey: 'hub.apps.comingSoon.title',
    descriptionKey: 'hub.apps.comingSoon.description',
    icon: '🧠',
    route: '/coming-soon',
    status: 'coming-soon',
  },
]
