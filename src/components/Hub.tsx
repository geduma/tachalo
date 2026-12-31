import { useState, useCallback } from 'react'
import { t, getStoredLang, setStoredLang, type Lang } from '../i18n'
import { APPS } from '../config/apps'
import AppCard from './AppCard'
import AppLogo from './AppLogo'
import FloatingIsland from './FloatingIsland'
import './Hub.css'

export default function Hub() {
  const [lang, setLang] = useState<Lang>(getStoredLang)

  const switchLang = useCallback((next: Lang) => {
    setStoredLang(next)
    setLang(next)
  }, [])

  return (
    <div className="hub">
      <header className="hub-header">
        <AppLogo size={44} className="hub-logo" />
        <h1 className="hub-title">{t('appName', lang)}</h1>
      </header>

      <main className="hub-body">
        <h2 className="hub-subtitle">{t('hub.subtitle', lang)}</h2>
        <ul className="app-grid">
          {APPS.map((app) => (
            <li key={app.id}>
              <AppCard app={app} lang={lang} />
            </li>
          ))}
        </ul>
      </main>

      <FloatingIsland>
        <select
          id="lang-switch"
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
