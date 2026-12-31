// Kids Library — deterministic zero-dependency icon asset generator.
//
// Usage: npm run generate:icons
// Writes 12 static files into public/ for favicon, iOS, Android and web manifest.

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  BRAND,
  logoSvgMarkup,
  rasterizeLogo,
} from './lib/logo-geometry.mjs'
import { buildIco, encodePngRgba } from './lib/png-ico.mjs'

const SCRIPT_DIR = fileURLToPath(new URL('.', import.meta.url))
const PUBLIC_DIR = join(SCRIPT_DIR, '..', 'public')

function png(size, fullBleed = false) {
  return encodePngRgba(size, size, rasterizeLogo({ size, fullBleed }))
}

function write(name, content) {
  writeFileSync(join(PUBLIC_DIR, name), content)
}

mkdirSync(PUBLIC_DIR, { recursive: true })

write('favicon.svg', logoSvgMarkup())
write('safari-pinned-tab.svg', logoSvgMarkup({ monochrome: '#000000' }))

const icoFrames = [16, 32, 48].map((size) => ({ size, png: png(size) }))
write('favicon.ico', buildIco(icoFrames))
for (const size of [16, 32, 48]) {
  write(`favicon-${size}x${size}.png`, icoFrames.find((frame) => frame.size === size).png)
}

// Full-bleed opaque 180x180 for iOS: no pre-rounded corners, no alpha < 255.
write('apple-touch-icon.png', png(180, true))
write('icon-192.png', png(192))
write('icon-512.png', png(512))
write('icon-maskable-192.png', png(192, true))
write('icon-maskable-512.png', png(512, true))

const manifest = {
  name: 'Kids Library',
  short_name: 'Kids Library',
  start_url: '/',
  scope: '/',
  display: 'browser',
  background_color: BRAND.paper,
  theme_color: BRAND.paper,
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}
write('site.webmanifest', `${JSON.stringify(manifest, null, 2)}\n`)

console.log('Generated 12 static icon assets in public/')
