import { Link } from 'react-router-dom'
import { t } from '../../../i18n'
import type { Lang } from '../../../i18n'
import { type ColoringDrawing } from '../data/catalog'
import { isDrawingReady } from '../data/catalog'
import { getDrawingSvgUrl } from '../data/svg-urls'
import './DrawingCard.css'

interface DrawingCardProps {
  drawing: ColoringDrawing
  categoryId: string
  lang: Lang
}

export default function DrawingCard({
  drawing,
  categoryId,
  lang,
}: DrawingCardProps) {
  const ready = isDrawingReady(drawing.id)
  const title = t(drawing.titleKey, lang)
  const to = `/coloring/${categoryId}/${drawing.id}`
  const previewUrl = ready ? getDrawingSvgUrl(drawing.id) : undefined

  return (
    <article
      className={`drawing-card ${ready ? '' : 'drawing-card--disabled'}`}
      data-testid="drawing-card"
    >
      {ready ? (
        <Link
          to={to}
          className="drawing-card-link"
          aria-label={t('common.open', lang)}
        >
          <div className="drawing-card-preview">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt=""
                className="drawing-card-preview-img"
                loading="lazy"
                draggable={false}
                aria-hidden="true"
              />
            ) : (
              <span className="drawing-card-blank-glyph" aria-hidden="true">
                ✏️
              </span>
            )}
          </div>
          <div className="drawing-card-footer">
            <h3 className="drawing-card-title">{title}</h3>
          </div>
        </Link>
      ) : (
        <div className="drawing-card-placeholder" aria-disabled="true">
          <div className="drawing-card-preview drawing-card-preview--empty">
            <span className="drawing-card-icon" aria-hidden="true">
              🖍️
            </span>
          </div>
          <h3 className="drawing-card-title">{title}</h3>
          <span className="drawing-card-badge">
            {t('coloring.card.comingSoon', lang)}
          </span>
        </div>
      )}
    </article>
  )
}
