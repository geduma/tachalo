// Kids Library — zero-dependency brand logo geometry and rasterizer.
//
// Single source of truth for the 64x64 vector logo, OKLCH->hex palette and
// software rasterizer. Pure module: no Node built-in imports (encoding lives
// in scripts/lib/png-ico.mjs).

export const VIEWBOX = '0 0 64 64'
export const VIEWBOX_SIZE = 64
export const SUPERSAMPLE = 4

// Exact OKLCH design tokens from src/index.css.
export const OKLCH_TOKENS = {
  paper: [0.968, 0.022, 85],
  paperSheet: [1, 0, 0],
  graphite: [0.25, 0.025, 285],
  vermilion: [0.55, 0.21, 30],
  amber: [0.76, 0.15, 78],
  mint: [0.72, 0.13, 162],
  sky: [0.72, 0.13, 235],
}

// Björn Ottosson OKLab -> linear sRGB -> clamped gamma-encoded sRGB hex.
export function oklchToHex(L, C, h) {
  const rad = (h * Math.PI) / 180
  const A = C * Math.cos(rad)
  const B = C * Math.sin(rad)
  const l_ = L + 0.3963377774 * A + 0.2158037573 * B
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B
  const s_ = L - 0.0894841775 * A - 1.2914855480 * B
  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ]
  return (
    '#' +
    linear
      .map((v) => {
        const clamped = Math.min(1, Math.max(0, v))
        const encoded =
          clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055
        return Math.round(encoded * 255)
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}

export const BRAND = Object.fromEntries(
  Object.entries(OKLCH_TOKENS).map(([name, [L, C, h]]) => [name, oklchToHex(L, C, h)]),
)

export const TILE_ROUNDED = {
  kind: 'rect',
  x: 2,
  y: 2,
  width: 60,
  height: 60,
  rx: 16,
  fill: BRAND.vermilion,
}

export const TILE_FULL_BLEED = {
  kind: 'rect',
  x: 0,
  y: 0,
  width: 64,
  height: 64,
  rx: 0,
  fill: BRAND.vermilion,
}

// Four bold foreground primitives: a 2x2 grid of rounded app tiles representing
// a kids app catalog. Grid total 32x32 (14px tiles + 4px gap), centered at (32,32),
// so all key art stays within the central circle of radius <= 23.04 (36% of width)
// and the 80% Apple safe zone.
export const LOGO_SHAPES = [
  { kind: 'rect', x: 16, y: 16, width: 14, height: 14, rx: 4, fill: BRAND.sky },
  { kind: 'rect', x: 34, y: 16, width: 14, height: 14, rx: 4, fill: BRAND.amber },
  { kind: 'rect', x: 16, y: 34, width: 14, height: 14, rx: 4, fill: BRAND.mint },
  { kind: 'rect', x: 34, y: 34, width: 14, height: 14, rx: 4, fill: BRAND.paperSheet },
]

export function sampleCubic(p0, c1, c2, p3, steps = 16) {
  const points = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const u = 1 - t
    points.push({
      x: u ** 3 * p0.x + 3 * u ** 2 * t * c1.x + 3 * u * t ** 2 * c2.x + t ** 3 * p3.x,
      y: u ** 3 * p0.y + 3 * u ** 2 * t * c1.y + 3 * u * t ** 2 * c2.y + t ** 3 * p3.y,
    })
  }
  return points
}

export function pathToPolygon(d, steps = 16) {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? []
  const points = []
  let i = 0
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  while (i < tokens.length) {
    const cmd = tokens[i++]
    if (cmd === 'M') {
      x = Number(tokens[i++])
      y = Number(tokens[i++])
      startX = x
      startY = y
      points.push({ x, y })
    } else if (cmd === 'L') {
      x = Number(tokens[i++])
      y = Number(tokens[i++])
      points.push({ x, y })
    } else if (cmd === 'C') {
      const c1 = { x: Number(tokens[i++]), y: Number(tokens[i++]) }
      const c2 = { x: Number(tokens[i++]), y: Number(tokens[i++]) }
      const p3 = { x: Number(tokens[i++]), y: Number(tokens[i++]) }
      points.push(...sampleCubic({ x, y }, c1, c2, p3, steps).slice(1))
      x = p3.x
      y = p3.y
    } else if (cmd === 'Z') {
      if (x !== startX || y !== startY) points.push({ x: startX, y: startY })
      x = startX
      y = startY
    }
  }
  return points
}

function shapeElement(shape, fill) {
  if (shape.kind === 'rect') {
    return `<rect x="${shape.x}" y="${shape.y}" width="${shape.width}" height="${shape.height}" rx="${shape.rx}" fill="${fill}"/>`
  }
  if (shape.kind === 'circle') {
    return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" fill="${fill}"/>`
  }
  return `<path d="${shape.d}" fill="${fill}"/>`
}

export function logoShapes({ fullBleed = false, monochrome = null } = {}) {
  if (monochrome) {
    return LOGO_SHAPES.map((shape) => ({ ...shape, fill: monochrome }))
  }
  return [fullBleed ? TILE_FULL_BLEED : TILE_ROUNDED, ...LOGO_SHAPES]
}

export function logoSvgMarkup({ fullBleed = false, monochrome = null } = {}) {
  const shapes = logoShapes({ fullBleed, monochrome })
  const body = shapes.map((shape) => `  ${shapeElement(shape, shape.fill)}`).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}">\n${body}\n</svg>\n`
}

function hexToRgba(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
}

function insideRoundedRect(sx, sy, shape) {
  const { x, y, width, height, rx } = shape
  if (sx < x || sx > x + width || sy < y || sy > y + height) return false
  const cx = Math.min(Math.max(sx, x + rx), x + width - rx)
  const cy = Math.min(Math.max(sy, y + rx), y + height - rx)
  return (sx - cx) ** 2 + (sy - cy) ** 2 <= rx * rx
}

function composite(buffer, offset, rgb, coverage) {
  if (coverage <= 0) return
  const dstA = buffer[offset + 3] / 255
  const outA = coverage + dstA * (1 - coverage)
  if (outA <= 0) return
  const dstWeight = (dstA * (1 - coverage)) / outA
  const srcWeight = coverage / outA
  buffer[offset] = rgb[0] * srcWeight + buffer[offset] * dstWeight
  buffer[offset + 1] = rgb[1] * srcWeight + buffer[offset + 1] * dstWeight
  buffer[offset + 2] = rgb[2] * srcWeight + buffer[offset + 2] * dstWeight
  buffer[offset + 3] = outA * 255
}

function pixelRange(min, max, unit, size) {
  return [
    Math.max(0, Math.floor(min / unit) - 1),
    Math.min(size - 1, Math.ceil(max / unit) + 1),
  ]
}

function scanlineIntersections(edges, sy) {
  const xs = []
  for (const [p1, p2] of edges) {
    const minY = Math.min(p1.y, p2.y)
    const maxY = Math.max(p1.y, p2.y)
    if (sy >= minY && sy < maxY) {
      xs.push(p1.x + ((sy - p1.y) / (p2.y - p1.y)) * (p2.x - p1.x))
    }
  }
  xs.sort((a, b) => a - b)
  return xs
}

function isInsideScanline(xs, sx) {
  let inside = false
  for (const x of xs) {
    if (x >= sx) break
    inside = !inside
  }
  return inside
}

export function rasterizeLogo({
  size,
  fullBleed = false,
  monochrome = null,
  supersample = SUPERSAMPLE,
} = {}) {
  const buffer = new Float64Array(size * size * 4)
  const unit = VIEWBOX_SIZE / size
  const shapes = logoShapes({ fullBleed, monochrome })
  const subSteps = supersample * supersample

  for (const shape of shapes) {
    const rgb = hexToRgba(shape.fill)
    let colStart, colEnd, rowStart, rowEnd

    if (shape.kind === 'rect') {
      ;[colStart, colEnd] = pixelRange(shape.x, shape.x + shape.width, unit, size)
      ;[rowStart, rowEnd] = pixelRange(shape.y, shape.y + shape.height, unit, size)
      for (let row = rowStart; row <= rowEnd; row++) {
        for (let col = colStart; col <= colEnd; col++) {
          let hits = 0
          for (let b = 0; b < supersample; b++) {
            const sy = (row + (b + 0.5) / supersample) * unit
            for (let a = 0; a < supersample; a++) {
              const sx = (col + (a + 0.5) / supersample) * unit
              if (insideRoundedRect(sx, sy, shape)) hits++
            }
          }
          composite(buffer, (row * size + col) * 4, rgb, hits / subSteps)
        }
      }
    } else if (shape.kind === 'circle') {
      ;[colStart, colEnd] = pixelRange(shape.cx - shape.r, shape.cx + shape.r, unit, size)
      ;[rowStart, rowEnd] = pixelRange(shape.cy - shape.r, shape.cy + shape.r, unit, size)
      const r2 = shape.r * shape.r
      for (let row = rowStart; row <= rowEnd; row++) {
        for (let col = colStart; col <= colEnd; col++) {
          let hits = 0
          for (let b = 0; b < supersample; b++) {
            const sy = (row + (b + 0.5) / supersample) * unit
            for (let a = 0; a < supersample; a++) {
              const sx = (col + (a + 0.5) / supersample) * unit
              if ((sx - shape.cx) ** 2 + (sy - shape.cy) ** 2 <= r2) hits++
            }
          }
          composite(buffer, (row * size + col) * 4, rgb, hits / subSteps)
        }
      }
    } else {
      const polygon = pathToPolygon(shape.d)
      const edges = []
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
      for (let i = 0; i < polygon.length; i++) {
        const p1 = polygon[i]
        const p2 = polygon[(i + 1) % polygon.length]
        edges.push([p1, p2])
        minX = Math.min(minX, p1.x)
        maxX = Math.max(maxX, p1.x)
        minY = Math.min(minY, p1.y)
        maxY = Math.max(maxY, p1.y)
      }
      ;[colStart, colEnd] = pixelRange(minX, maxX, unit, size)
      ;[rowStart, rowEnd] = pixelRange(minY, maxY, unit, size)
      for (let row = rowStart; row <= rowEnd; row++) {
        const rowHits = new Uint8Array(colEnd - colStart + 1)
        for (let b = 0; b < supersample; b++) {
          const sy = (row + (b + 0.5) / supersample) * unit
          const xs = scanlineIntersections(edges, sy)
          if (xs.length === 0) continue
          for (let col = colStart; col <= colEnd; col++) {
            for (let a = 0; a < supersample; a++) {
              const sx = (col + (a + 0.5) / supersample) * unit
              if (isInsideScanline(xs, sx)) rowHits[col - colStart]++
            }
          }
        }
        for (let col = colStart; col <= colEnd; col++) {
          const hits = rowHits[col - colStart]
          if (hits > 0) composite(buffer, (row * size + col) * 4, rgb, hits / subSteps)
        }
      }
    }
  }

  const out = new Uint8Array(size * size * 4)
  for (let i = 0; i < out.length; i++) out[i] = Math.round(buffer[i])
  return out
}
