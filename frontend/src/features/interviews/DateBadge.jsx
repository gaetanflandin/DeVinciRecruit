import PropTypes from 'prop-types'
import { cx, dateParts } from '../../lib/format'

/** Pastille « 15 / nov. » façon calendrier. */
export default function DateBadge({ date, muted = false }) {
  const { day, month } = dateParts(date)
  return (
    <div
      aria-hidden="true"
      className={cx(
        'flex size-16 shrink-0 flex-col items-center justify-center rounded-xl border',
        muted ? 'border-line bg-paper text-muted' : 'border-brand-100 bg-brand-50 text-brand-700',
      )}
    >
      <span className="tabular font-display text-2xl font-semibold leading-none">{day}</span>
      <span className="mt-1 text-xs uppercase tracking-wide">{month}</span>
    </div>
  )
}

DateBadge.propTypes = {
  date: PropTypes.string.isRequired,
  muted: PropTypes.bool,
}
