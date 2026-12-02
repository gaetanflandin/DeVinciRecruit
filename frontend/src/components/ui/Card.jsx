import PropTypes from 'prop-types'
import { cx } from '../../lib/format'

/** Conteneur blanc bordé, utilisé pour regrouper un bloc de contenu. */
export default function Card({ as: Tag = 'div', className, children, ...props }) {
  return (
    <Tag className={cx('rounded-2xl border border-line bg-surface', className)} {...props}>
      {children}
    </Tag>
  )
}

Card.propTypes = {
  as: PropTypes.elementType,
  className: PropTypes.string,
  children: PropTypes.node,
}
