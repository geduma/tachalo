import { Link } from 'react-router-dom'
import { useState, useCallback } from 'react'
import { getStoredLang, setStoredLang, t, type Lang } from '../../../i18n'
import { CATEGORIES } from '../data/catalog'
import CategoryCard from '../components/CategoryCard'
import AppLogo from '../../../components/AppLogo'
import FloatingIsland from '../../../components/FloatingIsland'
import './ColoringHubPage.css'

export default function ColoringHubPage() {
  const [lang, setLang] = useState<Lang>(getStoredLang)

  const switchLang = useCallback((next: Lang) => {
    setStoredLang(next)
    setLang(next)
  }, [])

  return (
    <div className="coloring-hub" lang={lang}>
      <header className="coloring-hub-header">
        <AppLogo size={44} className="coloring-hub-logo" />
        <div>
          <h1 className="coloring-hub-title">{t('coloring.hub.title', lang)}</h1>
          <p className="coloring-hub-subtitle">{t('coloring.hub.subtitle', lang)}</p>
        </div>
      </header>

      <main className="coloring-hub-body">
        <ul className="category-grid">
          {CATEGORIES.map((category) => (
            <li key={category.id}>
              <CategoryCard category={category} lang={lang} />
            </li>
          ))}
        </ul>
      </main>

      <FloatingIsland>
        <Link
          to="/"
          className="coloring-hub-back floating-island-back"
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
