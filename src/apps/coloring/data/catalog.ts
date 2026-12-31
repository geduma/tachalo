// Geduma Kids Library — Coloring module catalog
// 10 line-art categories x 8 SVG drawings = 80 SVG drawings, plus 1 free-draw
// blank-canvas category with 1 item = 11 categories / 81 ready items in total.
//
// H2: every drawing is a disabled placeholder because no final SVG exists yet.
// H3: 'animals-cat' and 'vehicles-car' receive real reference SVGs and are
// enabled by adding their ids to READY_DRAWING_IDS below.

export interface ColoringDrawing {
  id: string
  categoryId: string
  titleKey: string
  svgPath: string
  /** True for blank-canvas items that have no SVG line art. */
  blank?: boolean
}

export interface ColoringCategory {
  id: string
  titleKey: string
  icon: string
  drawings: ColoringDrawing[]
}

function drawing(
  categoryId: string,
  slug: string,
  titleKey: string,
): ColoringDrawing {
  return {
    id: `${categoryId}-${slug}`,
    categoryId,
    titleKey,
    // SVG files live under src/apps/coloring/drawings/<category>/<slug>.svg
    svgPath: `drawings/${categoryId}/${slug}.svg`,
  }
}

export const CATEGORIES: ColoringCategory[] = [
  {
    id: 'animals',
    titleKey: 'coloring.categories.animals.title',
    icon: '🐾',
    drawings: [
      drawing('animals', 'cat', 'coloring.drawings.animals.cat'),
      drawing('animals', 'dog', 'coloring.drawings.animals.dog'),
      drawing('animals', 'rabbit', 'coloring.drawings.animals.rabbit'),
      drawing('animals', 'bird', 'coloring.drawings.animals.bird'),
      drawing('animals', 'fish', 'coloring.drawings.animals.fish'),
      drawing('animals', 'turtle', 'coloring.drawings.animals.turtle'),
      drawing('animals', 'elephant', 'coloring.drawings.animals.elephant'),
      drawing('animals', 'lion', 'coloring.drawings.animals.lion'),
    ],
  },
  {
    id: 'vehicles',
    titleKey: 'coloring.categories.vehicles.title',
    icon: '🚗',
    drawings: [
      drawing('vehicles', 'car', 'coloring.drawings.vehicles.car'),
      drawing('vehicles', 'bus', 'coloring.drawings.vehicles.bus'),
      drawing('vehicles', 'bike', 'coloring.drawings.vehicles.bike'),
      drawing('vehicles', 'plane', 'coloring.drawings.vehicles.plane'),
      drawing('vehicles', 'boat', 'coloring.drawings.vehicles.boat'),
      drawing('vehicles', 'train', 'coloring.drawings.vehicles.train'),
      drawing('vehicles', 'truck', 'coloring.drawings.vehicles.truck'),
      drawing('vehicles', 'rocket', 'coloring.drawings.vehicles.rocket'),
    ],
  },
  {
    id: 'fruits',
    titleKey: 'coloring.categories.fruits.title',
    icon: '🍎',
    drawings: [
      drawing('fruits', 'apple', 'coloring.drawings.fruits.apple'),
      drawing('fruits', 'banana', 'coloring.drawings.fruits.banana'),
      drawing('fruits', 'orange', 'coloring.drawings.fruits.orange'),
      drawing('fruits', 'strawberry', 'coloring.drawings.fruits.strawberry'),
      drawing('fruits', 'grape', 'coloring.drawings.fruits.grape'),
      drawing('fruits', 'pear', 'coloring.drawings.fruits.pear'),
      drawing('fruits', 'watermelon', 'coloring.drawings.fruits.watermelon'),
      drawing('fruits', 'kiwi', 'coloring.drawings.fruits.kiwi'),
    ],
  },
  {
    id: 'nature',
    titleKey: 'coloring.categories.nature.title',
    icon: '🌳',
    drawings: [
      drawing('nature', 'tree', 'coloring.drawings.nature.tree'),
      drawing('nature', 'flower', 'coloring.drawings.nature.flower'),
      drawing('nature', 'sun', 'coloring.drawings.nature.sun'),
      drawing('nature', 'moon', 'coloring.drawings.nature.moon'),
      drawing('nature', 'cloud', 'coloring.drawings.nature.cloud'),
      drawing('nature', 'rainbow', 'coloring.drawings.nature.rainbow'),
      drawing('nature', 'leaf', 'coloring.drawings.nature.leaf'),
      drawing('nature', 'mountain', 'coloring.drawings.nature.mountain'),
    ],
  },
  {
    id: 'dinosaurs',
    titleKey: 'coloring.categories.dinosaurs.title',
    icon: '🦖',
    drawings: [
      drawing('dinosaurs', 't-rex', 'coloring.drawings.dinosaurs.t-rex'),
      drawing('dinosaurs', 'triceratops', 'coloring.drawings.dinosaurs.triceratops'),
      drawing('dinosaurs', 'stegosaurus', 'coloring.drawings.dinosaurs.stegosaurus'),
      drawing('dinosaurs', 'brachiosaurus', 'coloring.drawings.dinosaurs.brachiosaurus'),
      drawing('dinosaurs', 'velociraptor', 'coloring.drawings.dinosaurs.velociraptor'),
      drawing('dinosaurs', 'pterodactyl', 'coloring.drawings.dinosaurs.pterodactyl'),
      drawing('dinosaurs', 'spinosaurus', 'coloring.drawings.dinosaurs.spinosaurus'),
      drawing('dinosaurs', 'ankylosaurus', 'coloring.drawings.dinosaurs.ankylosaurus'),
    ],
  },
  {
    id: 'ocean',
    titleKey: 'coloring.categories.ocean.title',
    icon: '🌊',
    drawings: [
      drawing('ocean', 'whale', 'coloring.drawings.ocean.whale'),
      drawing('ocean', 'shark', 'coloring.drawings.ocean.shark'),
      drawing('ocean', 'dolphin', 'coloring.drawings.ocean.dolphin'),
      drawing('ocean', 'octopus', 'coloring.drawings.ocean.octopus'),
      drawing('ocean', 'crab', 'coloring.drawings.ocean.crab'),
      drawing('ocean', 'seahorse', 'coloring.drawings.ocean.seahorse'),
      drawing('ocean', 'jellyfish', 'coloring.drawings.ocean.jellyfish'),
      drawing('ocean', 'starfish', 'coloring.drawings.ocean.starfish'),
    ],
  },
  {
    id: 'space',
    titleKey: 'coloring.categories.space.title',
    icon: '🚀',
    drawings: [
      drawing('space', 'planet', 'coloring.drawings.space.planet'),
      drawing('space', 'star', 'coloring.drawings.space.star'),
      drawing('space', 'astronaut', 'coloring.drawings.space.astronaut'),
      drawing('space', 'alien', 'coloring.drawings.space.alien'),
      drawing('space', 'ufo', 'coloring.drawings.space.ufo'),
      drawing('space', 'comet', 'coloring.drawings.space.comet'),
      drawing('space', 'telescope', 'coloring.drawings.space.telescope'),
      drawing('space', 'satellite', 'coloring.drawings.space.satellite'),
    ],
  },
  {
    id: 'farm',
    titleKey: 'coloring.categories.farm.title',
    icon: '🐮',
    drawings: [
      drawing('farm', 'cow', 'coloring.drawings.farm.cow'),
      drawing('farm', 'pig', 'coloring.drawings.farm.pig'),
      drawing('farm', 'sheep', 'coloring.drawings.farm.sheep'),
      drawing('farm', 'horse', 'coloring.drawings.farm.horse'),
      drawing('farm', 'chicken', 'coloring.drawings.farm.chicken'),
      drawing('farm', 'duck', 'coloring.drawings.farm.duck'),
      drawing('farm', 'goat', 'coloring.drawings.farm.goat'),
      drawing('farm', 'donkey', 'coloring.drawings.farm.donkey'),
    ],
  },
  {
    id: 'sweets',
    titleKey: 'coloring.categories.sweets.title',
    icon: '🍬',
    drawings: [
      drawing('sweets', 'cake', 'coloring.drawings.sweets.cake'),
      drawing('sweets', 'icecream', 'coloring.drawings.sweets.icecream'),
      drawing('sweets', 'donut', 'coloring.drawings.sweets.donut'),
      drawing('sweets', 'cookie', 'coloring.drawings.sweets.cookie'),
      drawing('sweets', 'candy', 'coloring.drawings.sweets.candy'),
      drawing('sweets', 'cupcake', 'coloring.drawings.sweets.cupcake'),
      drawing('sweets', 'pie', 'coloring.drawings.sweets.pie'),
      drawing('sweets', 'chocolate', 'coloring.drawings.sweets.chocolate'),
    ],
  },
  {
    id: 'toys',
    titleKey: 'coloring.categories.toys.title',
    icon: '🧸',
    drawings: [
      drawing('toys', 'ball', 'coloring.drawings.toys.ball'),
      drawing('toys', 'teddy', 'coloring.drawings.toys.teddy'),
      drawing('toys', 'blocks', 'coloring.drawings.toys.blocks'),
      drawing('toys', 'car-toy', 'coloring.drawings.toys.car-toy'),
      drawing('toys', 'doll', 'coloring.drawings.toys.doll'),
      drawing('toys', 'train-toy', 'coloring.drawings.toys.train-toy'),
      drawing('toys', 'drum', 'coloring.drawings.toys.drum'),
      drawing('toys', 'kite', 'coloring.drawings.toys.kite'),
    ],
  },
  {
    id: 'free-draw',
    titleKey: 'coloring.categories.freeDraw.title',
    icon: '✏️',
    drawings: [
      {
        id: 'free-draw-blank',
        categoryId: 'free-draw',
        titleKey: 'coloring.drawings.freeDraw.blank',
        svgPath: '',
        blank: true,
      },
    ],
  },
]

export const CATEGORY_BY_ID: Map<string, ColoringCategory> = new Map(
  CATEGORIES.map((category) => [category.id, category]),
)

export const DRAWING_BY_ID: Map<string, ColoringDrawing> = new Map()
for (const category of CATEGORIES) {
  for (const drawing of category.drawings) {
    DRAWING_BY_ID.set(drawing.id, drawing)
  }
}

export function getCategory(categoryId: string): ColoringCategory | undefined {
  return CATEGORY_BY_ID.get(categoryId)
}

export function getDrawingsForCategory(
  categoryId: string,
): ColoringDrawing[] {
  const category = CATEGORY_BY_ID.get(categoryId)
  return category ? category.drawings : []
}

export function getDrawing(
  categoryId: string,
  drawingId: string,
): ColoringDrawing | undefined {
  const drawing = DRAWING_BY_ID.get(drawingId)
  return drawing && drawing.categoryId === categoryId ? drawing : undefined
}

// Drawing ids that can be opened for coloring.
// H5: all 80 SVG catalog drawings have a validated reference SVG and are live.
// H11: the free-draw blank canvas is also ready (no SVG required).
export const READY_DRAWING_IDS: Set<string> = new Set(
  CATEGORIES.flatMap((category) =>
    category.drawings.map((drawing) => drawing.id),
  ),
)

export function isDrawingReady(drawingId: string): boolean {
  return READY_DRAWING_IDS.has(drawingId)
}
