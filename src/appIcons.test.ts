/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { resolve } from 'node:path'
import {
  BRAND,
  OKLCH_TOKENS,
  VIEWBOX,
  LOGO_SHAPES,
  logoSvgMarkup,
  oklchToHex,
  pathToPolygon,
  rasterizeLogo,
  sampleCubic,
  // @ts-expect-error -- plain .mjs module has no TypeScript declaration file
} from '../scripts/lib/logo-geometry.mjs'
import {
  buildIco,
  crc32,
  encodePngRgba,
  // @ts-expect-error -- plain .mjs module has no TypeScript declaration file
} from '../scripts/lib/png-ico.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const publicPath = (name: string) => resolve(ROOT, 'public', name)

type PngChunk = { type: string; data: Buffer; crc: number; offset: number }

function readPngChunks(buf: Buffer): PngChunk[] {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  expect(buf.subarray(0, 8)).toEqual(sig)
  const chunks: PngChunk[] = []
  let offset = 8
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset)
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii')
    const data = buf.subarray(offset + 8, offset + 8 + length)
    const crc = buf.readUInt32BE(offset + 8 + length)
    expect(crc32(Buffer.concat([buf.subarray(offset + 4, offset + 8), data]))).toBe(crc)
    chunks.push({ type, data, crc, offset })
    offset += 12 + length
  }
  return chunks
}

function decodePngPixels(buf: Buffer): { width: number; height: number; pixels: Buffer } {
  const chunks = readPngChunks(buf)
  expect(chunks.map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'IEND'])
  const ihdr = chunks[0].data
  const width = ihdr.readUInt32BE(0)
  const height = ihdr.readUInt32BE(4)
  expect(ihdr[8]).toBe(8)
  expect(ihdr[9]).toBe(6)
  expect(ihdr[10]).toBe(0)
  expect(ihdr[11]).toBe(0)
  expect(ihdr[12]).toBe(0)
  const raw = inflateSync(chunks[1].data)
  expect(raw.length).toBe(height * (1 + width * 4))
  const pixels = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4)
    expect(raw[rowStart]).toBe(0)
    raw.copy(pixels, y * width * 4, rowStart + 1, rowStart + 1 + width * 4)
  }
  return { width, height, pixels }
}

describe('logo geometry', () => {
  it('converts OKLCH endpoints and exact brand tokens to hex', () => {
    expect(oklchToHex(1, 0, 0)).toBe('#ffffff')
    expect(oklchToHex(0, 0, 0)).toBe('#000000')
    expect(oklchToHex(OKLCH_TOKENS.paper[0], OKLCH_TOKENS.paper[1], OKLCH_TOKENS.paper[2])).toBe('#fbf4e4')
    expect(BRAND).toEqual({
      paper: '#fbf4e4',
      paperSheet: '#ffffff',
      graphite: '#20202d',
      vermilion: '#d02010',
      amber: '#e5a323',
      mint: '#47be8b',
      sky: '#3fb1ea',
    })
  })

  it('keeps five bold primitives (tile + 2x2 app grid) with no text, font or emoji', () => {
    expect(VIEWBOX).toBe('0 0 64 64')
    const svg = logoSvgMarkup()
    expect(svg).toContain('viewBox="0 0 64 64"')
    const primitives = svg.match(/<(rect|path|circle)\b/g) ?? []
    expect(primitives).toHaveLength(5)
    expect(svg).not.toMatch(/<text\b|font-family|font-size|emoji/i)
    expect(LOGO_SHAPES).toHaveLength(4)
    expect(LOGO_SHAPES.every((shape: { kind: string }) => shape.kind === 'rect')).toBe(true)
  })

  it('switches tile geometry between rounded and full bleed', () => {
    const rounded = logoSvgMarkup()
    const fullBleed = logoSvgMarkup({ fullBleed: true })
    expect(rounded).toContain('<rect x="2" y="2" width="60" height="60" rx="16" fill="#d02010"/>')
    expect(fullBleed).toContain('<rect x="0" y="0" width="64" height="64" rx="0" fill="#d02010"/>')
    expect(rounded).toBe(logoSvgMarkup())
  })

  it('renders a monochrome black silhouette for Safari pinned tabs', () => {
    const svg = logoSvgMarkup({ monochrome: '#000000' })
    // Monochrome silhouette keeps only the 2x2 foreground tiles (no background tile).
    expect(svg.match(/<rect\b/g)).toHaveLength(4)
    expect(svg).not.toContain('#d02010')
    expect(svg).not.toMatch(/fill="#(?!000000)/)
    expect(svg.match(/fill="#000000"/g)).toHaveLength(4)
  })

  it('samples cubic bezier curves with exact endpoints', () => {
    const pts = sampleCubic({ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 0 }, 8)
    expect(pts).toHaveLength(9)
    expect(pts[0]).toEqual({ x: 0, y: 0 })
    expect(pts[8]).toEqual({ x: 10, y: 0 })
    expect(pts[4].y).toBeCloseTo(7.5, 5)
  })

  it('fits maskable central circle (<=36% radius) and Apple 80% safe zone', () => {
    let maxDist = 0
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const shape of LOGO_SHAPES) {
      let points: Array<{ x: number; y: number }>
      if (shape.kind === 'circle') {
        points = Array.from({ length: 72 }, (_, i) => ({
          x: shape.cx + shape.r * Math.cos((i * Math.PI) / 36),
          y: shape.cy + shape.r * Math.sin((i * Math.PI) / 36),
        }))
      } else if (shape.kind === 'rect') {
        points = [
          { x: shape.x, y: shape.y },
          { x: shape.x + shape.width, y: shape.y },
          { x: shape.x + shape.width, y: shape.y + shape.height },
          { x: shape.x, y: shape.y + shape.height },
        ]
      } else {
        points = pathToPolygon(shape.d, 32)
      }
      for (const p of points) {
        maxDist = Math.max(maxDist, Math.hypot(p.x - 32, p.y - 32))
        minX = Math.min(minX, p.x)
        maxX = Math.max(maxX, p.x)
        minY = Math.min(minY, p.y)
        maxY = Math.max(maxY, p.y)
      }
    }
    expect(maxDist).toBeLessThanOrEqual(64 * 0.36)
    expect(minX).toBeGreaterThanOrEqual(64 * 0.1)
    expect(maxX).toBeLessThanOrEqual(64 * 0.9)
    expect(minY).toBeGreaterThanOrEqual(64 * 0.1)
    expect(maxY).toBeLessThanOrEqual(64 * 0.9)
  })

  it('keeps logo-geometry.mjs pure with zero Node built-in imports', () => {
    const source = readFileSync(resolve(ROOT, 'scripts/lib/logo-geometry.mjs'), 'utf8')
    const imports = [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1])
    expect(imports).toEqual([])
    expect(source).not.toContain('node:zlib')
    expect(source).not.toContain('Buffer.')
  })

  it('keeps PNG/ICO encoding in png-ico.mjs importing only node:zlib', () => {
    const source = readFileSync(resolve(ROOT, 'scripts/lib/png-ico.mjs'), 'utf8')
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
    expect(imports).toEqual(['node:zlib'])
  })
})

describe('PNG and ICO encoders', () => {
  it('encodes an 8-bit RGBA PNG with filter-0 rows and valid CRCs', () => {
    const rgba = new Uint8Array(4 * 4 * 4)
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = 208
      rgba[i + 1] = 32
      rgba[i + 2] = 16
      rgba[i + 3] = 255
    }
    const png = Buffer.from(encodePngRgba(4, 4, rgba))
    const decoded = decodePngPixels(png)
    expect(decoded.width).toBe(4)
    expect(decoded.height).toBe(4)
    expect(decoded.pixels).toEqual(Buffer.from(rgba))
  })

  it('renders solid interior fills without repeated-composite washout', () => {
    // (41, 41) lies inside the bottom-right white app tile (paperSheet), away from edges.
    for (const size of [32, 64, 128]) {
      const scale = size / 64
      const rgba = rasterizeLogo({ size, fullBleed: true })
      const offset = (Math.round(41 * scale) * size + Math.round(41 * scale)) * 4
      expect([...rgba.subarray(offset, offset + 4)]).toEqual([255, 255, 255, 255])
    }
  })

  it('rasterizes full-bleed artwork with alpha 255 on every pixel', () => {
    const rgba = rasterizeLogo({ size: 64, fullBleed: true })
    expect(rgba).toHaveLength(64 * 64 * 4)
    for (let i = 3; i < rgba.length; i += 4) expect(rgba[i]).toBe(255)
    // Corners must be opaque vermilion, not transparent or darkened.
    expect([...rgba.subarray(0, 4)]).toEqual([208, 32, 16, 255])
  })

  it('builds a three-entry PNG-in-ICO with in-bounds offsets', () => {
    const frames = [16, 32, 48].map((size) => ({
      size,
      png: Buffer.from(encodePngRgba(size, size, new Uint8Array(size * size * 4).fill(255))),
    }))
    const ico = Buffer.from(buildIco(frames))
    expect(ico.subarray(0, 4)).toEqual(Buffer.from([0, 0, 1, 0]))
    expect(ico.readUInt16LE(4)).toBe(3)
    let offset = 6 + 3 * 16
    frames.forEach((frame, index) => {
      const entry = 6 + index * 16
      expect(ico[entry]).toBe(frame.size)
      expect(ico[entry + 1]).toBe(frame.size)
      expect(ico[entry + 2]).toBe(0)
      expect(ico[entry + 3]).toBe(0)
      expect(ico.readUInt16LE(entry + 4)).toBe(1)
      expect(ico.readUInt16LE(entry + 6)).toBe(32)
      expect(ico.readUInt32LE(entry + 8)).toBe(frame.png.length)
      expect(ico.readUInt32LE(entry + 12)).toBe(offset)
      expect(ico.subarray(offset, offset + frame.png.length)).toEqual(frame.png)
      offset += frame.png.length
    })
    expect(offset).toBe(ico.length)
  })
})

describe('generated static public assets', () => {
  const pngFiles = [
    ['favicon-16x16.png', 16],
    ['favicon-32x32.png', 32],
    ['favicon-48x48.png', 48],
    ['apple-touch-icon.png', 180],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-maskable-192.png', 192],
    ['icon-maskable-512.png', 512],
  ] as const

  it.each(pngFiles)('%s has valid RGBA PNG structure and matching dimensions', (name, size) => {
    const decoded = decodePngPixels(readFileSync(publicPath(name)))
    expect(decoded.width).toBe(size)
    expect(decoded.height).toBe(size)
  })

  it.each(['apple-touch-icon.png', 'icon-maskable-192.png', 'icon-maskable-512.png'])(
    '%s is full-bleed opaque with alpha 255 everywhere',
    (name) => {
      const { pixels, width, height } = decodePngPixels(readFileSync(publicPath(name)))
      let opaque = true
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] !== 255) opaque = false
      }
      expect(opaque).toBe(true)
      expect([...pixels.subarray(0, 4)]).toEqual([208, 32, 16, 255])
      const last = ((height - 1) * width + width - 1) * 4
      expect([...pixels.subarray(last, last + 4)]).toEqual([208, 32, 16, 255])
    },
  )

  it('writes standalone SVGs without text or font references', () => {
    for (const name of ['favicon.svg', 'safari-pinned-tab.svg']) {
      const svg = readFileSync(publicPath(name), 'utf8')
      expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">')
      expect(svg).not.toMatch(/<text\b|font-family|font-size/i)
    }
    expect(readFileSync(publicPath('safari-pinned-tab.svg'), 'utf8')).not.toContain('#d02010')
  })

  it('writes a 3-frame ICO with in-bounds PNG entries', () => {
    const ico = readFileSync(publicPath('favicon.ico'))
    expect(ico.subarray(0, 4)).toEqual(Buffer.from([0, 0, 1, 0]))
    expect(ico.readUInt16LE(4)).toBe(3)
    let offset = 6 + 3 * 16
    for (const [index, size] of [16, 32, 48].entries()) {
      const entry = 6 + index * 16
      expect(ico[entry]).toBe(size)
      const length = ico.readUInt32LE(entry + 8)
      expect(ico.readUInt32LE(entry + 12)).toBe(offset)
      expect(readPngChunks(ico.subarray(offset, offset + length)).map((c) => c.type)).toEqual([
        'IHDR', 'IDAT', 'IEND',
      ])
      offset += length
    }
    expect(offset).toBe(ico.length)
  })

  it('writes a webmanifest whose icons match real PNG dimensions', () => {
    const manifest = JSON.parse(readFileSync(publicPath('site.webmanifest'), 'utf8'))
    expect(manifest).toMatchObject({
      name: 'Kids Library',
      short_name: 'Kids Library',
      start_url: '/',
      scope: '/',
      display: 'browser',
      background_color: '#fbf4e4',
      theme_color: '#fbf4e4',
    })
    expect(manifest.icons).toEqual([
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ])
    for (const icon of manifest.icons) {
      const name = icon.src.slice(1)
      const { width, height } = decodePngPixels(readFileSync(publicPath(name)))
      expect(icon.sizes).toBe(`${width}x${height}`)
    }
  })
})

describe('index.html head contract', () => {
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8')

  it('keeps viewport meta and title byte-identical', () => {
    expect(html).toContain(
      '<meta\n      name="viewport"\n      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"\n    />',
    )
    expect(html).toContain('<title>Kids Library</title>')
    expect(html).not.toContain('apple-mobile-web-app-capable')
  })

  it('declares the exact icon, manifest, theme-color and app-title tags', () => {
    expect(html).toContain('<link rel="icon" type="image/x-icon" href="/favicon.ico" />')
    expect(html).toContain('<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />')
    expect(html).toContain('<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />')
    expect(html).toContain('<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg" />')
    expect(html).toContain('<link rel="mask-icon" href="/safari-pinned-tab.svg" color="#d02010" />')
    expect(html).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />')
    expect(html).toContain('<link rel="manifest" href="/site.webmanifest" />')
    expect(html).toContain('<meta name="theme-color" content="#fbf4e4" />')
    expect(html).toContain('<meta name="apple-mobile-web-app-title" content="Kids Library" />')
    expect(html.match(/type="image\/svg\+xml"/g)).toHaveLength(1)
  })

  it('references only existing public assets', () => {
    const hrefs = [...html.matchAll(/href="(\/[^"]+)"/g)].map((m) => m[1])
    expect(hrefs.length).toBeGreaterThan(0)
    for (const href of hrefs) {
      expect(() => readFileSync(publicPath(href.slice(1)))).not.toThrow()
    }
  })

  it('copies every referenced icon and manifest into dist/ after build', () => {
    const distDir = resolve(ROOT, 'dist')
    if (!existsSync(distDir)) return
    const hrefs = [...html.matchAll(/href="(\/[^"]+)"/g)].map((m) => m[1])
    for (const href of hrefs) {
      const distFile = resolve(distDir, href.slice(1))
      expect(existsSync(distFile), `${href} must exist in dist/`).toBe(true)
      expect(readFileSync(distFile).equals(readFileSync(publicPath(href.slice(1))))).toBe(true)
    }
    for (const extra of ['favicon-48x48.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png']) {
      expect(existsSync(resolve(distDir, extra)), `${extra} must exist in dist/`).toBe(true)
    }
  })

  it('keeps committed public SVGs in sync with the geometry source', () => {
    expect(readFileSync(publicPath('favicon.svg'), 'utf8')).toBe(logoSvgMarkup())
    expect(readFileSync(publicPath('safari-pinned-tab.svg'), 'utf8')).toBe(
      logoSvgMarkup({ monochrome: '#000000' }),
    )
  })
})
