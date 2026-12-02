import PropTypes from 'prop-types'
import { useState } from 'react'
import { cx, initials } from '../../lib/format'

// Logo générique utilisé quand une association n'a pas de vrai logo
export const DEFAULT_LOGO = '/logos/default.svg'

const SIZES = {
  sm: 'size-10 rounded-lg text-sm',
  md: 'size-14 rounded-xl text-lg',
  lg: 'size-24 rounded-2xl text-3xl',
}

/**
 * Logo d'une association. Si l'image manque ou ne se charge pas,
 * on affiche un monogramme avec les initiales.
 */
export default function AssociationLogo({ association, size = 'md' }) {
  const [failed, setFailed] = useState(false)
  const showImage = association.logoUrl && association.logoUrl !== DEFAULT_LOGO && !failed

  if (showImage) {
    return (
      <img
        src={association.logoUrl}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={cx('shrink-0 border border-line bg-white object-contain p-1', SIZES[size])}
      />
    )
  }

  return (
    <span aria-hidden="true" className={cx('flex shrink-0 items-center justify-center bg-brand-50 font-display font-semibold text-brand-700', SIZES[size])}>
      {initials(association.name)}
    </span>
  )
}

AssociationLogo.propTypes = {
  association: PropTypes.shape({
    name: PropTypes.string.isRequired,
    logoUrl: PropTypes.string,
  }).isRequired,
  size: PropTypes.oneOf(Object.keys(SIZES)),
}
