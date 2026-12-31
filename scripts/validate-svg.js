// Kids Library — SVG contract validator for coloring reference drawings.
//
// Usage: npm run validate:svg   (node scripts/validate-svg.js)
//
// Checks every SVG under src/apps/coloring/drawings/<category>/<drawing>.svg:
//   - viewBox="0 0 512 512"
//   - stroke color #111827 everywhere it is set
//   - stroke-width between 8 and 10
//   - fill="none" except small black details; no white fills
//   - no <text>, gradients, images, scripts, or inline event handlers
//   - file size <= 8 KB
//   - line art keeps a 24 px margin inside the viewBox
//   - enclosed region count is between 5 and 15 (magic-fill targets)
//   - no leaks: rasterized mask lines enclose their regions
// Then builds a contact sheet (contact-sheet.svg) for human approval.
//
// Exit code is 1 when any drawing fails.

import { readFileSync, readdirSync, statSync, writeFileSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'
import { JSDOM } from 'jsdom'

const SCRIPT_DIR = fileURLToPath(new URL('.', import.meta.url))
const DRAWINGS_ROOT = join(SCRIPT_DIR, '..', 'src', 'apps', 'coloring', 'drawings')
const CONTACT_SHEET = join(DRAWINGS_ROOT, 'contact-sheet.svg')

const VIEWBOX = '0 0 512 512'
const STROKE_COLOR = '#111827'
const STROKE_MIN = 8
const STROKE_MAX = 10
const MAX_BYTES = 8 * 1024
const MARGIN = 24
const MARGIN_TOLERANCE = 2
const REGION_MIN = 5
const REGION_MAX = 15
// Canvas units == viewBox units (512x512); rasterize at 1:1.
const RASTER_SIZE = 512

const FORBIDDEN_TAGS = new Set([
  'text',
  'script',
  'image',
  'lineargradient',
  'radialgradient',
  'mesh',
  'pattern',
  'defs',
  'animate',
  'animatetransform',
  'animatemotion',
  'set',
])

const SHAPE_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline'])

const failures = []
const results = []
const shortNameOf = (file) => file.split('/').slice(-2).join('/')

function parseFill(value) {
  const v = value.trim()
  if (v === 'none') return { kind: 'none' }
  const mHex = v.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
  if (mHex) {
    let hex = mHex[1]
    if (hex.length === 3) hex = hex.split('').join('')
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return { kind: 'rgb', r, g, b }
  }
  const mRgb = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/)
  if (mRgb) {
    return { kind: 'rgb', r: Number(mRgb[1]), g: Number(mRgb[2]), b: Number(mRgb[3]) }
  }
  return { kind: 'unknown', raw: v }
}

function isDark({ r, g, b }) {
  return r + g + b < 160
}

// Structural checks only. Returns a list of human-readable problems (empty = ok).
function checkStructure(root) {
  const reasons = []
  let strokeWidthSeen = false

  const walk = (el) => {
    const tag = el.tagName.toLowerCase()
    if (FORBIDDEN_TAGS.has(tag)) {
      reasons.push(`forbidden element <${tag}>`)
    }
    for (const attr of el.attributes) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on')) {
        reasons.push(`inline event handler ${attr.name}`)
      }
      if (name === 'stroke' && attr.value !== STROKE_COLOR) {
        reasons.push(`stroke is "${attr.value}", expected "${STROKE_COLOR}"`)
      }
      if (name === 'stroke-width') {
        strokeWidthSeen = true
        const w = Number(attr.value)
        if (!Number.isFinite(w) || w < STROKE_MIN || w > STROKE_MAX) {
          reasons.push(`stroke-width is "${attr.value}", expected between ${STROKE_MIN} and ${STROKE_MAX}`)
        }
      }
      if (name === 'fill') {
        const fill = parseFill(attr.value)
        if (fill.kind === 'none') continue
        if (fill.kind === 'unknown') {
          reasons.push(`fill "${fill.raw}" must be "none" or a black detail`)
          continue
        }
        // rgb/rgba fills: black detail ok, white or any other color forbidden.
        if (!isDark(fill)) {
          reasons.push(`fill "${attr.value}" must be "none" or a black detail`)
        }
      }
    }
    if (
      SHAPE_TAGS.has(tag) &&
      !el.getAttribute('fill') &&
      !el.getAttribute('stroke') &&
      !hasStyledAncestor(el)
    ) {
      reasons.push(`<${tag}> has neither fill nor stroke (invisible / default fill)`)
    }
    for (const child of el.children) walk(child)
  }
  function hasStyledAncestor(el) {
    let ancestor = el.parentElement
    while (ancestor) {
      if (ancestor.getAttribute('fill') || ancestor.getAttribute('stroke')) return true
      ancestor = ancestor.parentElement
    }
    return false
  }

  walk(root)

  if (!strokeWidthSeen) {
    reasons.push('no stroke-width set (lines must be 8-10 px)')
  }

  return reasons
}

/* ------------------------------------------------------------------ */
/* Rasterizer: turns SVG strokes into a 512x512 line mask (1 = line). */
/* ------------------------------------------------------------------ */

function tokenizePathData(d) {
  const tokens = []
  const re = /([A-Za-z])|(-?\d*\.?\d+(?:[eE][+-]?\d+)?)/g
  d.replace(re, (match, cmd, num) => {
    if (cmd) tokens.push({ type: 'cmd', cmd: cmd.toUpperCase() })
    else tokens.push({ type: 'num', v: Number(num) })
  })
  return tokens
}

function flattenCubic(p0, c1, c2, p3, out, depth) {
  if (depth > 16) { out.push({ x: p3.x, y: p3.y }); return }
  const dx = p3.x - p0.x
  const dy = p3.y - p0.y
  const len = Math.hypot(dx, dy) || 1
  const dist = (p, a, b, c) => Math.abs(c * (p.y - a.y) - b * (p.x - a.x)) / len
  const d1 = dist(c1, p0, dx, dy)
  const d2 = dist(c2, p0, dx, dy)
  if (d1 < 0.25 && d2 < 0.25) {
    out.push({ x: p3.x, y: p3.y })
    return
  }
  const t = 0.5
  const cp1 = { x: p0.x + (c1.x - p0.x) * t, y: p0.y + (c1.y - p0.y) * t }
  const cp2 = { x: c1.x + (c2.x - c1.x) * t, y: c1.y + (c2.y - c1.y) * t }
  const cp3 = { x: c2.x + (p3.x - c2.x) * t, y: c2.y + (p3.y - c2.y) * t }
  const mp1 = { x: cp1.x + (cp2.x - cp1.x) * t, y: cp1.y + (cp2.y - cp1.y) * t }
  const mp2 = { x: cp2.x + (cp3.x - cp2.x) * t, y: cp2.y + (cp3.y - cp2.y) * t }
  const end = { x: mp1.x + (mp2.x - mp1.x) * t, y: mp1.y + (mp2.y - mp1.y) * t }
  flattenCubic(p0, cp1, cp2, mp1, out, depth + 1)
  flattenCubic(mp1, mp2, cp3, p3, out, depth + 1)
}

function flattenQuad(p0, c1, p2, out, depth) {
  if (depth > 16) { out.push({ x: p2.x, y: p2.y }); return }
  const dx = p2.x - p0.x
  const dy = p2.y - p0.y
  const len = Math.hypot(dx, dy) || 1
  const dist = (p) => Math.abs(dx * (p0.y - p.y) - dy * (p0.x - p.x)) / len
  if (dist(c1) < 0.25) { out.push({ x: p2.x, y: p2.y }); return }
  const q1 = { x: (p0.x + c1.x) / 2, y: (p0.y + c1.y) / 2 }
  const q2 = { x: (c1.x + p2.x) / 2, y: (c1.y + p2.y) / 2 }
  const mid = { x: (q1.x + q2.x) / 2, y: (q1.y + q2.y) / 2 }
  flattenQuad(p0, q1, mid, out, depth + 1)
  flattenQuad(mid, q2, p2, out, depth + 1)
}

function pathToSegments(d, strokeWidth) {
  const segments = []
  const tokens = tokenizePathData(d)
  let x = 0, y = 0
  let startX = 0, startY = 0
  let lastCmd = null
  let i = 0
  const readNum = () => {
    const t = tokens[i]
    if (!t || t.type !== 'num') return 0
    i++
    return t.v
  }
  const lineTo = (nx, ny) => {
    segments.push({ x1: x, y1: y, x2: nx, y2: ny, w: strokeWidth })
    x = nx; y = ny
  }
  while (i < tokens.length) {
    const t = tokens[i]
    if (t.type === 'cmd') {
      lastCmd = t.cmd
      i++
      switch (lastCmd) {
        case 'M': {
          x = readNum(); y = readNum(); startX = x; startY = y
          while (i < tokens.length && tokens[i].type === 'num') {
            lineTo(readNum(), readNum())
          }
          break
        }
        case 'L':
          while (i < tokens.length && tokens[i].type === 'num') {
            lineTo(readNum(), readNum())
          }
          break
        case 'H':
          while (i < tokens.length && tokens[i].type === 'num') {
            lineTo(readNum(), y)
          }
          break
        case 'V':
          while (i < tokens.length && tokens[i].type === 'num') {
            lineTo(x, readNum())
          }
          break
        case 'C': {
          while (i < tokens.length && tokens[i].type === 'num') {
            const c1x = readNum(), c1y = readNum()
            const c2x = readNum(), c2y = readNum()
            const x2 = readNum(), y2 = readNum()
            const pts = []
            flattenCubic({ x, y }, { x: c1x, y: c1y }, { x: c2x, y: c2y }, { x: x2, y: y2 }, pts, 0)
            for (const p of pts) lineTo(p.x, p.y)
          }
          break
        }
        case 'Q': {
          while (i < tokens.length && tokens[i].type === 'num') {
            const c1x = readNum(), c1y = readNum()
            const x2 = readNum(), y2 = readNum()
            const pts = []
            flattenQuad({ x, y }, { x: c1x, y: c1y }, { x: x2, y: y2 }, pts, 0)
            for (const p of pts) lineTo(p.x, p.y)
          }
          break
        }
        case 'Z':
          lineTo(startX, startY)
          break
        default:
          while (i < tokens.length && tokens[i].type === 'num') i++
      }
    } else {
      i++
    }
  }
  return segments
}

function rectSegments(el, w) {
  const x = Number(el.getAttribute('x') || 0)
  const y = Number(el.getAttribute('y') || 0)
  const width = Number(el.getAttribute('width') || 0)
  const height = Number(el.getAttribute('height') || 0)
  return [
    { x1: x, y1: y, x2: x + width, y2: y, w },
    { x1: x + width, y1: y, x2: x + width, y2: y + height, w },
    { x1: x + width, y1: y + height, x2: x, y2: y + height, w },
    { x1: x, y1: y + height, x2: x, y2: y, w },
  ]
}

function ellipseSegments(cx, cy, rx, ry, w) {
  const segments = []
  const steps = Math.max(24, Math.ceil(2 * Math.PI * Math.max(rx, ry) / 2))
  let prev = null
  for (let k = 0; k <= steps; k++) {
    const t = (2 * Math.PI * k) / steps
    const px = cx + rx * Math.cos(t)
    const py = cy + ry * Math.sin(t)
    if (prev) segments.push({ x1: prev.x, y1: prev.y, x2: px, y2: py, w })
    prev = { x: px, y: py }
  }
  return segments
}

function circleSegments(el, w) {
  const cx = Number(el.getAttribute('cx') || 0)
  const cy = Number(el.getAttribute('cy') || 0)
  const r = Math.max(0, Number(el.getAttribute('r') || 0))
  return ellipseSegments(cx, cy, r, r, w)
}

function lineSegments(el, w) {
  return [{
    x1: Number(el.getAttribute('x1') || 0),
    y1: Number(el.getAttribute('y1') || 0),
    x2: Number(el.getAttribute('x2') || 0),
    y2: Number(el.getAttribute('y2') || 0),
    w,
  }]
}

function pointsList(attr) {
  return (attr || '').split(/[\s,]+/).filter(Boolean).map(Number)
}

function polylineSegments(el, w, closed) {
  const nums = pointsList(el.getAttribute('points'))
  const segments = []
  for (let k = 0; k + 1 < nums.length; k += 2) {
    segments.push({ x1: nums[k], y1: nums[k + 1], x2: nums[k + 2], y2: nums[k + 3], w })
  }
  if (closed && nums.length >= 4) {
    segments.push({ x1: nums[nums.length - 2], y1: nums[nums.length - 1], x2: nums[0], y2: nums[1], w })
  }
  return segments
}

function collectSegments(root) {
  const segments = []
  const rootWidth = root.getAttribute('stroke-width')
  const walk = (el) => {
    const tag = el.tagName.toLowerCase()
    const strokeWidthAttr = el.getAttribute('stroke-width')
    const w = strokeWidthAttr != null ? Number(strokeWidthAttr)
      : rootWidth != null ? Number(rootWidth) : 9
    if (tag === 'path') {
      const d = el.getAttribute('d')
      if (d) segments.push(...pathToSegments(d, w))
    } else if (tag === 'rect') {
      segments.push(...rectSegments(el, w))
    } else if (tag === 'circle') {
      segments.push(...circleSegments(el, w))
    } else if (tag === 'ellipse') {
      segments.push(...ellipseSegments(
        Number(el.getAttribute('cx') || 0),
        Number(el.getAttribute('cy') || 0),
        Number(el.getAttribute('rx') || 0),
        Number(el.getAttribute('ry') || 0), w))
    } else if (tag === 'line') {
      segments.push(...lineSegments(el, w))
    } else if (tag === 'polyline') {
      segments.push(...polylineSegments(el, w, false))
    } else if (tag === 'polygon') {
      segments.push(...polylineSegments(el, w, true))
    }
    for (const child of el.children) walk(child)
  }
  walk(root)
  return segments
}

function rasterizeMask(segments) {
  const W = RASTER_SIZE, H = RASTER_SIZE
  const mask = new Uint8Array(W * H)
  const setPx = (px, py) => {
    const x = Math.round(px), y = Math.round(py)
    if (x >= 0 && x < W && y >= 0 && y < H) mask[y * W + x] = 1
  }
  const stamp = (cx, cy, r) => {
    const r2 = r * r
    for (let dy = -r; dy <= r; dy++) {
      const dxlim = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)))
      const baseY = cy + dy
      for (let dx = -dxlim; dx <= dxlim; dx++) setPx(cx + dx, baseY)
    }
  }
  for (const seg of segments) {
    const dx = seg.x2 - seg.x1
    const dy = seg.y2 - seg.y1
    const len = Math.hypot(dx, dy)
    const r = Math.max(1, Math.ceil(seg.w / 2))
    const steps = Math.max(1, Math.ceil(len / 0.5))
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      stamp(seg.x1 + dx * t, seg.y1 + dy * t, r)
    }
  }
  return { mask, W, H }
}

function checkRaster(file, root, maskInfo) {
  const { mask, W, H } = maskInfo
  const reasons = []

  // Margin: dark pixels must stay inside [MARGIN, size - MARGIN]
  let minX = W, minY = H, maxX = -1, maxY = -1
  for (let y = 0; y < H; y++) {
    const base = y * W
    for (let x = 0; x < W; x++) {
      if (mask[base + x]) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  const bounds = { minX, minY, maxX, maxY }
  if (maxX >= 0) {
    if (minX < MARGIN - MARGIN_TOLERANCE) reasons.push(`artwork starts at x=${minX} (margin ${MARGIN}px required)`)
    if (maxX > W - MARGIN + MARGIN_TOLERANCE) reasons.push(`artwork ends at x=${maxX} (margin ${MARGIN}px required)`)
    if (minY < MARGIN - MARGIN_TOLERANCE) reasons.push(`artwork starts at y=${minY} (margin ${MARGIN}px required)`)
    if (maxY > H - MARGIN + MARGIN_TOLERANCE) reasons.push(`artwork ends at y=${maxY} (margin ${MARGIN}px required)`)
  }

  // Flood-fill the background from all four edges (4-connectivity).
  const seen = new Uint8Array(W * H)
  const stack = []
  const seed = (x, y) => {
    const idx = y * W + x
    if (mask[idx] || seen[idx]) return
    seen[idx] = 1
    stack.push(idx)
  }
  for (let x = 0; x < W; x++) { seed(x, 0); seed(x, H - 1) }
  for (let y = 0; y < H; y++) { seed(0, y); seed(W - 1, y) }
  while (stack.length) {
    const idx = stack.pop()
    const x = idx % W, y = Math.floor(idx / W)
    if (x > 0 && !mask[idx - 1] && !seen[idx - 1]) { seen[idx - 1] = 1; stack.push(idx - 1) }
    if (x < W - 1 && !mask[idx + 1] && !seen[idx + 1]) { seen[idx + 1] = 1; stack.push(idx + 1) }
    if (y > 0 && !mask[idx - W] && !seen[idx - W]) { seen[idx - W] = 1; stack.push(idx - W) }
    if (y < H - 1 && !mask[idx + W] && !seen[idx + W]) { seen[idx + W] = 1; stack.push(idx + W) }
  }

  // Remaining background pixels are enclosed regions (magic-fill targets).
  let regions = 0
  const regionSizes = []
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x
      if (mask[idx] || seen[idx]) continue
      regions++
      let size = 0
      const regionStack = [idx]
      seen[idx] = 1
      while (regionStack.length) {
        const c = regionStack.pop()
        size++
        const cx = c % W, cy = Math.floor(c / W)
        if (cx > 0 && !mask[c - 1] && !seen[c - 1]) { seen[c - 1] = 1; regionStack.push(c - 1) }
        if (cx < W - 1 && !mask[c + 1] && !seen[c + 1]) { seen[c + 1] = 1; regionStack.push(c + 1) }
        if (cy > 0 && !mask[c - W] && !seen[c - W]) { seen[c - W] = 1; regionStack.push(c - W) }
        if (cy < H - 1 && !mask[c + W] && !seen[c + W]) { seen[c + W] = 1; regionStack.push(c + W) }
      }
      regionSizes.push(size)
    }
  }

  if (regions < REGION_MIN || regions > REGION_MAX) {
    reasons.push(`region count is ${regions} (expected between ${REGION_MIN} and ${REGION_MAX})`)
  }

  return { ok: reasons.length === 0, reasons, regions, regionSizes, bounds }
}

/* ------------------------------------------------------------------ */
/* Contact sheet                                                       */
/* ------------------------------------------------------------------ */

function escXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildContactSheet(results) {
  const cell = 220
  const cols = 4
  const rows = Math.ceil(results.length / cols)
  const pad = 40
  const width = pad * 2 + cols * cell
  const height = pad * 2 + rows * cell + 120

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="none" stroke="#111827" stroke-width="2">`
  svg += `<rect width="${width}" height="${height}" fill="#f7f5f9"/>`
  svg += `<text x="${pad}" y="28" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#1f1f33">Kids Library — Coloring reference drawings contact sheet</text>`
  svg += `<text x="${pad}" y="50" font-family="system-ui, sans-serif" font-size="12" fill="#6b6b80">validate:svg results — green = PASS, red = FAIL</text>`

  results.forEach((result, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = pad + col * cell + cell / 2
    const cy = pad + 70 + row * cell + cell / 2
    const ok = result.ok
    svg += `<rect x="${cx - cell / 2 + 6}" y="${cy - cell / 2 + 6}" width="${cell - 12}" height="${cell - 12}" fill="#ffffff" stroke="${ok ? '#15803d' : '#b91c1c'}" stroke-width="2" rx="8"/>`
    if (result.markup) {
      const scale = (cell - 34) / 512
      const tx = cx - (512 * scale) / 2
      const ty = cy - (512 * scale) / 2
      svg += `<g transform="translate(${tx},${ty}) scale(${scale})">${result.markup}</g>`
    }
    svg += `<text x="${cx}" y="${cy + cell / 2 - 10}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#1f1f33">${escXml(result.shortName)}</text>`
    if (ok) {
      svg += `<text x="${cx}" y="${cy + cell / 2 + 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#15803d">PASS · ${result.regions} regions · ${result.sizeKB} KB</text>`
    } else {
      svg += `<text x="${cx}" y="${cy + cell / 2 + 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#b91c1c">FAIL: ${escXml(result.reasons.join('; '))}</text>`
    }
  })
  svg += `</svg>`
  return svg
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

function collectSvgFiles(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) collectSvgFiles(full, files)
    else if (entry.isFile() && entry.name.endsWith('.svg') && entry.name !== 'contact-sheet.svg') {
      files.push(full)
    }
  }
  return files
}

const files = collectSvgFiles(DRAWINGS_ROOT).sort()

for (const file of files) {
  const stat = statSync(file)
  const svgText = readFileSync(file, 'utf8')
  const sizeKB = (stat.size / 1024).toFixed(2)
  const shortName = shortNameOf(file)
  const entry = { file, ok: true, sizeKB, shortName, reasons: [] }

  if (stat.size > MAX_BYTES) {
    entry.ok = false
    entry.reasons.push(`file size ${sizeKB} KB exceeds ${MAX_BYTES / 1024} KB`)
    entry.markup = undefined
  } else {
    let dom
    try {
      dom = new JSDOM(svgText, { contentType: 'image/svg+xml' })
    } catch (err) {
      dom = null
      entry.ok = false
      entry.reasons.push(`SVG parse error: ${err.message}`)
    }
    if (dom) {
      const structural = checkStructure(dom.window.document.documentElement)
      entry.reasons.push(...structural)
      entry.ok = entry.ok && structural.length === 0
    }

    if (entry.ok && dom) {
      const segments = collectSegments(dom.window.document.documentElement)
      const maskInfo = rasterizeMask(segments)
      const raster = checkRaster(file, dom.window.document.documentElement, maskInfo)
      entry.reasons.push(...raster.reasons)
      entry.ok = entry.ok && raster.ok
      entry.regions = raster.regions
      entry.bounds = raster.bounds
      entry.markup = dom.window.document.documentElement.innerHTML
    }
  }

  results.push(entry)
}

// Write contact sheet for human approval (even when some drawings fail).
const sheet = buildContactSheet(results)
try {
  writeFileSync(CONTACT_SHEET, sheet)
} catch (err) {
  console.error(`could not write contact sheet: ${err.message}`)
  process.exit(1)
}

let failed = 0
console.log('validate:svg — coloring reference drawings\n')
for (const result of results) {
  const mark = result.ok ? 'PASS' : 'FAIL'
  const tail = result.regions != null ? ` · regions: ${result.regions}` : ''
  const bounds = result.bounds ? ` · bounds: [${result.bounds.minX},${result.bounds.minY},${result.bounds.maxX},${result.bounds.maxY}]` : ''
  console.log(`${mark.padEnd(6)} ${result.shortName} (${result.sizeKB} KB)${tail}${bounds}`)
  if (!result.ok) {
    failed++
    console.log(`      → ${result.reasons.join('; ')}`)
  }
}
console.log(`\n${results.length} drawing(s) checked, ${failed} failure(s). Contact sheet: ${CONTACT_SHEET}`)

process.exit(failed > 0 ? 1 : 0)
