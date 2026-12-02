import PropTypes from 'prop-types'
import { cx } from '../../lib/format'

const TONES = {
  pending: 'bg-pending-bg text-pending-fg',
  info: 'bg-info-bg text-info-fg',
  success: 'bg-success-bg text-success-fg',
  neutral: 'bg-neutral-bg text-neutral-fg',
  danger: 'bg-danger-bg text-danger-fg',
  brand: 'bg-brand-50 text-brand-700',
}

/** Petite étiquette colorée (statut, catégorie…). */
export default function Badge({ tone = 'neutral', className, children }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone], className)}>
      {children}
    </span>
  )
}

Badge.propTypes = {
  tone: PropTypes.oneOf(Object.keys(TONES)),
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
}
