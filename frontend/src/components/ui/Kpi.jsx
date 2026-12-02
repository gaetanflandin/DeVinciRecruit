import PropTypes from 'prop-types'
import Card from './Card'

/** Chiffre clé d'un tableau de bord (à placer dans un <dl>). */
export default function Kpi({ label, value, hint, highlight }) {
  return (
    <Card className={highlight ? 'border-brand-100 bg-brand-50 px-5 py-4' : 'px-5 py-4'}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="tabular mt-1 font-display text-4xl font-semibold text-ink">{value}</dd>
      {hint && <dd className="mt-1 text-xs text-muted">{hint}</dd>}
    </Card>
  )
}

Kpi.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.number.isRequired,
  hint: PropTypes.string,
  highlight: PropTypes.bool,
}
