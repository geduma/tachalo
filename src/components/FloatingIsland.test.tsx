/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL as NodeURL } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import FloatingIsland from './FloatingIsland'

describe('FloatingIsland (H7 US-4)', () => {
  it('renders children inside a single bottom island landmark', () => {
    render(
      <FloatingIsland>
        <button type="button">Action</button>
      </FloatingIsland>,
    )

    const island = document.querySelector('.floating-island') as HTMLElement
    expect(island).not.toBeNull()
    expect(island.contains(screen.getByRole('button', { name: 'Action' }))).toBe(
      true,
    )
  })

  it('uses fixed bottom anchoring with safe-area and pan-x pan-y controls only', () => {
    const moduleUrl: string = import.meta.url
    const css = readFileSync(
      fileURLToPath(new NodeURL('./FloatingIsland.css', moduleUrl)),
      'utf8',
    )

    expect(css).toMatch(/\.floating-island\s*\{[^}]*position:\s*fixed/s)
    expect(css).toMatch(
      /\.floating-island\s*\{[^}]*bottom:\s*calc\([^}]*env\(safe-area-inset-bottom\)/s,
    )
    expect(css).toMatch(/\.floating-island\s*\{[^}]*left:\s*50%/s)
    expect(css).toMatch(/\.floating-island\s*\{[^}]*transform:\s*translateX\(-50%\)/s)
    expect(css).toContain('touch-action: pan-x pan-y')
    expect(css).not.toContain('touch-action: none')
  })

  it('reserves bottom clearance on all three list roots including desktop media query', () => {
    const moduleUrl: string = import.meta.url
    const resolveFromHere = (relative: string) =>
      readFileSync(
        fileURLToPath(new NodeURL(relative, moduleUrl)),
        'utf8',
      )

    const hubCss = resolveFromHere('./Hub.css')
    const coloringHubCss = resolveFromHere(
      '../apps/coloring/pages/ColoringHubPage.css',
    )
    const categoryCss = resolveFromHere(
      '../apps/coloring/pages/ColoringCategoryPage.css',
    )

    for (const css of [hubCss, coloringHubCss, categoryCss]) {
      expect(css).toContain('padding-bottom: var(--island-clearance')
      expect(css).not.toContain('overflow: hidden')
    }

    const desktopBlock = (css: string) =>
      css.split('@media (min-width: 1024px)')[1] ?? ''
    expect(desktopBlock(hubCss)).toContain(
      'padding-bottom: var(--island-clearance)',
    )
    expect(desktopBlock(coloringHubCss)).toContain(
      'padding-bottom: var(--island-clearance)',
    )
    expect(desktopBlock(categoryCss)).toContain(
      'padding-bottom: var(--island-clearance)',
    )
  })
})
