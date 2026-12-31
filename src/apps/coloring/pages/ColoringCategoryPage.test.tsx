import { describe, it, expect, beforeEach } from 'vitest'
import {
  render,
  screen,
  waitFor,
  fireEvent,
} from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ColoringCategoryPage from './ColoringCategoryPage'

function renderCategoryPage(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={ [initialEntry] }>
      <Routes>
        <Route
          path="/coloring/:categoryId"
          element={<ColoringCategoryPage />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ColoringCategoryPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders 8 drawing cards for animals: all ready', async () => {
    renderCategoryPage('/coloring/animals')

    await waitFor(() =>
      expect(screen.getByText('Animales')).toBeInTheDocument(),
    )

    const cards = screen.getAllByTestId('drawing-card')
    expect(cards).toHaveLength(8)

    // H5: all drawings are ready → every title sits inside a link
    expect(screen.getByText('Gato').closest('a')).not.toBeNull()
    expect(screen.getByText('Perro').closest('a')).not.toBeNull()
    expect(screen.getByText('León').closest('a')).not.toBeNull()

    // no disabled placeholders remain
    const disabledCards = document.querySelectorAll(
      '.drawing-card--disabled',
    )
    expect(disabledCards).toHaveLength(0)
    expect(screen.queryAllByText('Próximamente')).toHaveLength(0)
  })

  it('renders vehicle drawings with Spanish titles', async () => {
    renderCategoryPage('/coloring/vehicles')

    await waitFor(() =>
      expect(screen.getByText('Vehículos')).toBeInTheDocument(),
    )

    expect(screen.getAllByTestId('drawing-card')).toHaveLength(8)
    expect(screen.getByText('Coche')).toBeInTheDocument()
    expect(screen.getByText('Cohete')).toBeInTheDocument()
  })

  it('renders each drawing card with its own lazy SVG preview', async () => {
    renderCategoryPage('/coloring/animals')

    const cards = screen.getAllByTestId('drawing-card')
    expect(cards).toHaveLength(8)
    const srcs = cards.map((card) => {
      const preview = card.querySelector('.drawing-card-preview-img')
      expect(preview).not.toBeNull()
      expect(preview).toHaveAttribute('loading', 'lazy')
      expect(preview).toHaveAttribute('draggable', 'false')
      return preview?.getAttribute('src')
    })
    expect(new Set(srcs).size).toBe(8)
  })

  it('shows not found for an unknown category', async () => {
    renderCategoryPage('/coloring/does-not-exist')

    await waitFor(() =>
      expect(
        screen.getByText('Categoría no encontrada / Category not found'),
      ).toBeInTheDocument(),
    )
    expect(screen.queryAllByTestId('drawing-card')).toHaveLength(0)
  })

  it('places Back and language selector in the bottom island, not the header', () => {
    renderCategoryPage('/coloring/animals')

    const island = document.querySelector('.floating-island') as HTMLElement
    expect(island).not.toBeNull()
    const back = screen.getByRole('link', { name: 'Atrás' })
    expect(back).toHaveAttribute('href', '/coloring')
    expect(island.contains(back)).toBe(true)

    const select = screen.getByRole('combobox', { name: 'Idioma' })
    expect(island.contains(select)).toBe(true)

    const header = document.querySelector(
      '.coloring-category-header',
    ) as HTMLElement
    expect(header.querySelector('a')).toBeNull()
    expect(header.contains(back)).toBe(false)
    expect(header.contains(select)).toBe(false)
    expect(header.querySelector('.coloring-category-title')).not.toBeNull()
  })

  it('switches language from the island immediately and persists it', () => {
    renderCategoryPage('/coloring/animals')

    fireEvent.change(screen.getByRole('combobox', { name: 'Idioma' }), {
      target: { value: 'en' },
    })

    expect(localStorage.getItem('geduma_kids_language')).toBe('en')
    expect(screen.getByText('Cat')).toBeInTheDocument()
    expect(screen.queryByText('Gato')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/coloring',
    )
    expect(
      screen.getByRole('combobox', { name: 'Language' }),
    ).toBeInTheDocument()
  })

  it('renders drawing cards without decorative arrows and keeps their links', () => {
    const { container } = renderCategoryPage('/coloring/animals')

    const arrowChar = String.fromCharCode(8250)
    const cards = screen.getAllByTestId('drawing-card')
    expect(cards).toHaveLength(8)
    cards.forEach((card) => {
      expect(card.querySelector('[class*="-arrow"]')).toBeNull()
      expect(card.textContent).not.toContain(arrowChar)
    })

    const cat = screen.getByText('Gato')
    expect(cat.closest('a')).toHaveAttribute(
      'href',
      '/coloring/animals/animals-cat',
    )
    fireEvent.click(cat)
    expect(container.querySelector('[class*="-arrow"]')).toBeNull()
  })

  it('renders the free-draw category with 1 enabled blank canvas card', async () => {
    renderCategoryPage('/coloring/free-draw')

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Dibujo libre' }),
      ).toBeInTheDocument(),
    )

    expect(screen.getAllByTestId('drawing-card')).toHaveLength(1)
    const blankTitle = screen.getByText('Lienzo en blanco')
    expect(blankTitle.closest('a')).toHaveAttribute(
      'href',
      '/coloring/free-draw/free-draw-blank',
    )
    expect(blankTitle.closest('a')?.querySelector('.drawing-card-preview-img')).toBeNull()
    expect(blankTitle.closest('a')?.querySelector('.drawing-card-blank-glyph')).toHaveTextContent('✏️')
    expect(document.querySelectorAll('.drawing-card--disabled')).toHaveLength(0)
    expect(screen.queryAllByText('Próximamente')).toHaveLength(0)
  })

  it('shows English free-draw labels after switching language', () => {
    renderCategoryPage('/coloring/free-draw')

    fireEvent.change(screen.getByRole('combobox', { name: 'Idioma' }), {
      target: { value: 'en' },
    })

    expect(
      screen.getByRole('heading', { level: 1, name: 'Free draw' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Blank canvas')).toBeInTheDocument()
  })
})
