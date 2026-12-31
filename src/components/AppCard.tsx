import { Link } from 'react-router-dom'
import { t } from '../i18n'
import { type AppRegistryItem } from '../config/apps'
import type { Lang } from '../i18n'
import './AppCard.css'

interface AppCardProps {
  app: AppRegistryItem
  lang: Lang
}

export default function AppCard({ app, lang }: AppCardProps) {
  const disabled = app.status === 'coming-soon'

  return (
    <article className={`app-card ${disabled ? 'app-card--disabled' : ''}`}>
      <div className="app-card-icon">{app.icon}</div>
      <h3 className="app-card-title">{t(app.titleKey, lang)}</h3>
      <p className="app-card-desc">{t(app.descriptionKey, lang)}</p>
      {disabled ? (
        <span className="app-card-badge">{t('hub.apps.comingSoon.title', lang)}</span>
      ) : (
        <Link to={app.route} className="app-card-button" aria-label={t('common.open', lang)}>
          {t('common.open', lang)}
        </Link>
      )}
    </article>
  )
}
