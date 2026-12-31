import { describe, it, expect, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import App from './App'
import { setStoredLang } from './i18n'

describe('Hub', () => {
  beforeEach(() => {
    localStorage.clear()
    setStoredLang('es')
  })

  it('renders app cards in Spanish by default', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('Kids Library')).toBeInTheDocument()
    expect(screen.getByText('Estudio de Colorear')).toBeInTheDocument()
  })

  it('switches to English and persists language from the bottom island', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    const island = document.querySelector('.floating-island') as HTMLElement
    expect(island).not.toBeNull()
    const select = screen.getByRole('combobox', { name: 'Idioma' })
    expect(island.contains(select)).toBe(true)
    expect(document.querySelector('.hub-language')).toBeNull()
    expect(
      document.querySelector('.hub-header')?.contains(select),
    ).toBe(false)

    fireEvent.change(select, { target: { value: 'en' } })
    expect(screen.getByText('Coloring Studio')).toBeInTheDocument()
    expect(screen.queryByText('Estudio de Colorear')).not.toBeInTheDocument()
    expect(localStorage.getItem('geduma_kids_language')).toBe('en')
    expect(
      screen.getByRole('combobox', { name: 'Language' }),
    ).toBeInTheDocument()
  })
})

describe('Coloring routes', () => {
  beforeEach(() => {
    localStorage.clear()
    setStoredLang('es')
  })

  it('navigates from hub to the coloring category hub', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('link', { name: /abrir/i }))

    await waitFor(() =>
      expect(screen.getByText('Estudio de Colorear')).toBeInTheDocument(),
    )
    expect(screen.getByText('Animales')).toBeInTheDocument()
    expect(screen.getByText('Dibujo libre')).toBeInTheDocument()
    expect(screen.getAllByTestId('category-card')).toHaveLength(11)
  })

  it('navigates from coloring hub to a category and shows its drawings', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('link', { name: /abrir/i }))
    await waitFor(() =>
      expect(screen.getByText('Animales')).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole('link', { name: 'Animales' }))
    await waitFor(
      () => expect(screen.getByText('Gato')).toBeInTheDocument(),
      { timeout: 5000 },
    )

    expect(screen.getByText('Animales')).toBeInTheDocument()
    expect(screen.getAllByTestId('drawing-card')).toHaveLength(8)
    // H5: all 8 drawings are ready and rendered as links
    expect(screen.getByText('Gato').closest('a')).not.toBeNull()
    expect(document.querySelectorAll('.drawing-card--disabled')).toHaveLength(0)
  })

  it('keeps English through coloring navigation when language was switched', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Idioma'), {
      target: { value: 'en' },
    })
    expect(screen.getByText('Coloring Studio')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: /open/i }))
    await waitFor(() =>
      expect(screen.getByText('Coloring Studio')).toBeInTheDocument(),
    )
    expect(screen.getByText('Animals')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Animals' }))
    await waitFor(() => expect(screen.getByText('Cat')).toBeInTheDocument(), {
      timeout: 5000,
    })
    expect(screen.getByText('Animals')).toBeInTheDocument()
  })
})
