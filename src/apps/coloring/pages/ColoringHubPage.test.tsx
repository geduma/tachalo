import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ColoringHubPage from './ColoringHubPage'

describe('ColoringHubPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the coloring hub with 11 large category cards in Spanish', () => {
    render(
      <MemoryRouter initialEntries={['/coloring']}>
        <ColoringHubPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Estudio de Colorear')).toBeInTheDocument()
    expect(
      screen.getByText('Elige una categoría y un dibujo para colorear'),
    ).toBeInTheDocument()

    const cards = screen.getAllByTestId('category-card')
    expect(cards).toHaveLength(11)

    expect(screen.getByText('Animales')).toBeInTheDocument()
    expect(screen.getByText('Vehículos')).toBeInTheDocument()
    expect(screen.getByText('Frutas')).toBeInTheDocument()
    expect(screen.getByText('Juguetes')).toBeInTheDocument()
    expect(screen.getByText('Dibujo libre')).toBeInTheDocument()

    // every category card links to its category route
    expect(
      screen.getByRole('link', { name: 'Animales' }).getAttribute('href'),
    ).toBe('/coloring/animals')
    expect(
      screen.getByRole('link', { name: 'Juguetes' }).getAttribute('href'),
    ).toBe('/coloring/toys')
    expect(
      screen.getByRole('link', { name: 'Dibujo libre' }).getAttribute('href'),
    ).toBe('/coloring/free-draw')
  })

  it('renders category cards with lazy, non-draggable SVG previews and a blank-canvas glyph', () => {
    render(
      <MemoryRouter initialEntries={['/coloring']}>
        <ColoringHubPage />
      </MemoryRouter>,
    )

    const cards = screen.getAllByTestId('category-card')
    expect(cards).toHaveLength(11)
    cards.forEach((card) => {
      expect(card).toHaveClass('category-card')
      expect(card.querySelector('.category-card-icon')).not.toBeNull()
      expect(card.querySelector('.category-card-title')).not.toBeNull()
      if (card.getAttribute('data-category') === 'free-draw') {
        expect(card.querySelector('.category-card-preview-img')).toBeNull()
        expect(
          card.querySelector('.category-card-blank-glyph'),
        ).toHaveTextContent('✏️')
      } else {
        const preview = card.querySelector('.category-card-preview-img')
        expect(preview).not.toBeNull()
        expect(preview).toHaveAttribute('loading', 'lazy')
        expect(preview).toHaveAttribute('draggable', 'false')
      }
    })
  })

  it('places Back and language selector in the bottom island, not the header', () => {
    render(
      <MemoryRouter initialEntries={['/coloring']}>
        <ColoringHubPage />
      </MemoryRouter>,
    )

    const island = document.querySelector('.floating-island') as HTMLElement
    expect(island).not.toBeNull()
    const back = screen.getByRole('link', { name: 'Atrás' })
    expect(back).toHaveAttribute('href', '/')
    expect(island.contains(back)).toBe(true)

    const select = screen.getByRole('combobox', { name: 'Idioma' })
    expect(island.contains(select)).toBe(true)

    const header = document.querySelector(
      '.coloring-hub-header',
    ) as HTMLElement
    expect(header.querySelector('a')).toBeNull()
    expect(header.contains(back)).toBe(false)
    expect(header.contains(select)).toBe(false)
    expect(header.querySelector('.coloring-hub-title')).not.toBeNull()
  })

  it('switches language from the island immediately and persists it', () => {
    render(
      <MemoryRouter initialEntries={['/coloring']}>
        <ColoringHubPage />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByRole('combobox', { name: 'Idioma' }), {
      target: { value: 'en' },
    })

    expect(localStorage.getItem('geduma_kids_language')).toBe('en')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Coloring Studio' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Animals' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(
      screen.getByRole('combobox', { name: 'Language' }),
    ).toBeInTheDocument()
  })

  it('renders a decorative logo before the heading that keeps its size on es/en toggle', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/coloring']}>
        <ColoringHubPage />
      </MemoryRouter>,
    )

    const header = container.querySelector('.coloring-hub-header') as HTMLElement
    const logo = header.querySelector('svg.coloring-hub-logo') as SVGElement
    expect(logo).not.toBeNull()
    expect(logo.nextElementSibling?.querySelector('.coloring-hub-title')).not.toBeNull()
    expect(logo).toHaveAttribute('width', '44')
    expect(logo).toHaveAttribute('height', '44')
    expect(logo).toHaveAttribute('aria-hidden', 'true')
    expect(logo).toHaveAttribute('focusable', 'false')

    fireEvent.change(screen.getByRole('combobox', { name: 'Idioma' }), {
      target: { value: 'en' },
    })
    const logoEn = header.querySelector('svg.coloring-hub-logo') as SVGElement
    expect(logoEn.getAttribute('width')).toBe('44')
    expect(logoEn.getAttribute('height')).toBe('44')
  })

  it('renders category cards without decorative arrow spans and keeps navigation', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/coloring']}>
        <ColoringHubPage />
      </MemoryRouter>,
    )

    const arrowChar = String.fromCharCode(8250)
    const cards = screen.getAllByTestId('category-card')
    expect(cards).toHaveLength(11)
    cards.forEach((card) => {
      expect(card.querySelector('[class*="-arrow"]')).toBeNull()
      expect(card.textContent).not.toContain(arrowChar)
    })

    expect(screen.getByText('Animales')).toBeInTheDocument()
    expect(screen.getAllByText('8 dibujos')).toHaveLength(10)
    expect(screen.getByText('1 dibujo')).toBeInTheDocument()
    expect(cards[0].querySelector('.category-card-count')).toHaveTextContent(
      '8 dibujos',
    )
    const link = screen.getByRole('link', { name: 'Animales' })
    expect(link).toHaveAttribute('href', '/coloring/animals')
    fireEvent.click(link)
    expect(container.querySelector('[class*="-arrow"]')).toBeNull()
  })
})
