import PropTypes from 'prop-types'
import useDocumentTitle from '../../lib/useDocumentTitle'

/**
 * En-tête de page « carnet » : un petit repère numéroté, un titre serif,
 * une description et des actions à droite.
 * Met aussi à jour le titre de l'onglet (`documentTitle`, ou `title` s'il s'agit d'un texte).
 */
export default function PageHeader({ eyebrow, title, description, actions, documentTitle }) {
  useDocumentTitle(documentTitle ?? (typeof title === 'string' ? title : undefined))

  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

PageHeader.propTypes = {
  eyebrow: PropTypes.node,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  actions: PropTypes.node,
  documentTitle: PropTypes.string,
}
