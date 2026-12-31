import { Link, useParams } from 'react-router-dom'
import { useState, useCallback } from 'react'
import { getStoredLang, setStoredLang, t, type Lang } from '../../../i18n'
import { getCategory, getDrawingsForCategory } from '../data/catalog'
import DrawingCard from '../components/DrawingCard'
import FloatingIsland from '../../../components/FloatingIsland'
import './ColoringCategoryPage.css'

export default function ColoringCategoryPage() {
  const [lang, setLang] = useState<Lang>(getStoredLang)
  const { categoryId } = useParams<{ categoryId: string }>()
  const category = getCategory(categoryId ?? '')
  const drawings = getDrawingsForCategory(categoryId ?? '')

  const switchLang = useCallback((next: Lang) => {
    setStoredLang(next)
    setLang(next)
  }, [])

  if (!category) {
    return (
      <div className="coloring-category not-found" lang={lang}>
        <h1>{t('coloring.back', lang)}</h1>
        <p>Categoría no encontrada / Category not found</p>
      </div>
    )
  }

  return (
    <div
      className="coloring-category"
      data-category={category.id}
      lang={lang}
    >
      <header className="coloring-category-header">
        <div>
          <h1 className="coloring-category-title">{t(category.titleKey, lang)}</h1>
          <p className="coloring-category-count">
            {drawings.length} {t('coloring.card.items', lang)}
          </p>
        </div>
      </header>

      <main className="coloring-category-body">
        <ul className="drawing-grid">
          {drawings.map((drawing) => (
            <li key={drawing.id}>
              <DrawingCard
                drawing={drawing}
                categoryId={category.id}
                lang={lang}
              />
            </li>
          ))}
        </ul>
      </main>

      <FloatingIsland>
        <Link
          to="/coloring"
          className="coloring-category-back floating-island-back"
          aria-label={t('common.back', lang)}
        >
          ‹ {t('coloring.back', lang)}
        </Link>
        <select
          value={lang}
          onChange={(e) => switchLang(e.target.value as Lang)}
          className="language-select"
          aria-label={t('hub.language', lang)}
        >
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </FloatingIsland>
    </div>
  )
}
