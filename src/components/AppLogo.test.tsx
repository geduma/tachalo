/// <reference types="node" />
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AppLogo from './AppLogo'
import App from '../App'

const faviconSvg = readFileSync(
  resolve(import.meta.dirname, '../../public/favicon.svg'),
  'utf8',
)

function geometryOf(svg: Element) {
  return [...svg.children].map((el) => {
    const attrs: Record<string, string | null> = {}
    for (const name of ['x', 'y', 'width', 'height', 'rx', 'cx', 'cy', 'r', 'd', 'fill']) {
      const value = el.getAttribute(name)
      if (value !== null) attrs[name] = value
    }
    return { tag: el.tagName.toLowerCase(), attrs }
  })
}

describe('AppLogo', () => {
  it('renders a 44x44 decorative inline SVG by default', () => {
    const { container } = render(<AppLogo />)
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('viewBox', '0 0 64 64')
    expect(svg).toHaveAttribute('width', '44')
    expect(svg).toHaveAttribute('height', '44')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
    expect(svg).not.toHaveAttribute('role')
    expect(svg).not.toHaveAttribute('alt')
    expect(svg?.querySelector('text')).toBeNull()
  })

  it('accepts custom size and className', () => {
    const { container } = render(<AppLogo size={40} className="custom-logo" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '40')
    expect(svg).toHaveAttribute('height', '40')
    expect(svg).toHaveClass('custom-logo')
  })

  it('matches public/favicon.svg geometry and hex fills exactly', () => {
    const { container } = render(<AppLogo />)
    const doc = new DOMParser().parseFromString(faviconSvg, 'image/svg+xml')
    const reference = doc.documentElement
    expect(reference.tagName.toLowerCase()).toBe('svg')
    expect(reference.getAttribute('viewBox')).toBe('0 0 64 64')
    expect(geometryOf(container.querySelector('svg')!)).toEqual(geometryOf(reference))
  })
})

describe('AppLogo header placements', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('places the logo before the hub h1 without duplicating the app name', () => {
    const { container } = render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    const header = container.querySelector('.hub-header')!
    const logo = header.querySelector('.hub-logo')
    const title = header.querySelector('h1.hub-title')
    expect(logo).not.toBeNull()
    expect(title).not.toBeNull()
    expect(logo!.nextElementSibling).toBe(title)
    expect(logo).toHaveAttribute('width', '44')
    expect(logo).toHaveAttribute('height', '44')
    expect(screen.getAllByText('Geduma Kids Library')).toHaveLength(1)
  })

  it('keeps logo dimensions unchanged across es/en language toggle', () => {
    const { container } = render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    const logo = container.querySelector('.hub-logo')!
    expect(logo.getAttribute('width')).toBe('44')
    fireEvent.change(screen.getByLabelText('Idioma'), { target: { value: 'en' } })
    expect(container.querySelector('.hub-logo')?.getAttribute('width')).toBe('44')
    expect(container.querySelector('.hub-logo')?.getAttribute('height')).toBe('44')
  })

  it('places the logo before the coloring hub heading with no header link', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/coloring']}>
        <App />
      </MemoryRouter>,
    )
    const header = container.querySelector('.coloring-hub-header')!
    const logo = header.querySelector('.coloring-hub-logo')
    const title = header.querySelector('.coloring-hub-title')
    expect(logo).not.toBeNull()
    expect(title).not.toBeNull()
    expect(logo!.nextElementSibling?.contains(title)).toBe(true)
    expect(logo).toHaveAttribute('width', '44')
    expect(logo).toHaveAttribute('height', '44')
    expect(header.querySelector('a')).toBeNull()
  })

  it('does not render the app logo on the coloring drawing page', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/coloring/animals/animals-cat']}>
        <App />
      </MemoryRouter>,
    )
    await waitFor(() => expect(container.querySelector('.paint-canvas')).not.toBeNull())
    expect(container.querySelector('.hub-logo')).toBeNull()
    expect(container.querySelector('.coloring-hub-logo')).toBeNull()
    expect(container.querySelector('svg[viewBox="0 0 64 64"]')).toBeNull()
  })
})
