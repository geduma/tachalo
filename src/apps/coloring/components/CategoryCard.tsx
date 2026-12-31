import { Link } from 'react-router-dom'
import { t } from '../../../i18n'
import type { Lang } from '../../../i18n'
import { type ColoringCategory } from '../data/catalog'
import { getCategoryPreviewUrl } from '../data/svg-urls'
import './CategoryCard.css'

interface CategoryCardProps {
  category: ColoringCategory
  lang: Lang
}

export default function CategoryCard({
  category,
  lang,
}: CategoryCardProps) {
  const drawingCount = category.drawings.length
  const pluralItemsLabel = t('coloring.card.items', lang)
  const itemsLabel =
    drawingCount === 1 && pluralItemsLabel.endsWith('s')
      ? pluralItemsLabel.slice(0, -1)
      : pluralItemsLabel
  const previewUrl = getCategoryPreviewUrl(category.id)

  return (
    <article
      className="category-card"
      data-category={category.id}
      data-testid="category-card"
    >
      <Link
        to={`/coloring/${category.id}`}
        className="category-card-link"
        aria-label={t(category.titleKey, lang)}
      >
        <div className="category-card-preview">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt=""
              className="category-card-preview-img"
              loading="lazy"
              draggable={false}
              aria-hidden="true"
            />
          ) : (
            <span className="category-card-blank-glyph" aria-hidden="true">
              {category.icon}
            </span>
          )}
          <span className="category-card-icon" aria-hidden="true">
            {category.icon}
          </span>
        </div>
        <div className="category-card-footer">
          <div className="category-card-heading">
            <h3 className="category-card-title">{t(category.titleKey, lang)}</h3>
            <p className="category-card-count">
              {drawingCount} {itemsLabel}
            </p>
          </div>
        </div>
      </Link>
    </article>
  )
}
