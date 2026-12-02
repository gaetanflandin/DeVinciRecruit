import PropTypes from 'prop-types'
import { errorMessage } from '../../lib/errors'
import { cx } from '../../lib/format'
import Button from './Button'

/** Blocs gris animés affichés pendant un chargement. */
export function LoadingState({ rows = 3, label = 'Chargement…' }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-16 animate-pulse rounded-2xl bg-line/60" />
      ))}
    </div>
  )
}

LoadingState.propTypes = { rows: PropTypes.number, label: PropTypes.string }

/** Message affiché quand une requête échoue, avec un bouton pour réessayer. */
export function ErrorState({ error, onRetry, messages }) {
  return (
    <div role="alert" className="rounded-2xl border border-brand-100 bg-brand-50 p-6 text-center">
      <p className="font-display text-lg font-semibold text-brand-800">Oups, le chargement a échoué</p>
      <p className="mt-1 text-sm text-brand-800">{errorMessage(error, messages)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  )
}

ErrorState.propTypes = {
  error: PropTypes.object,
  onRetry: PropTypes.func,
  messages: PropTypes.object,
}

/** Message affiché quand une liste est vide. */
export function EmptyState({ title, description, action, className }) {
  return (
    <div className={cx('rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center', className)}>
      <p className="font-display text-xl font-semibold text-ink">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

EmptyState.propTypes = {
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  action: PropTypes.node,
  className: PropTypes.string,
}

/**
 * Gère les trois états d'une requête TanStack Query : chargement, erreur, vide.
 * `children` est une fonction qui reçoit les données une fois chargées.
 */
export function QueryState({ query, isEmpty, empty, loadingRows, errorMessages, children }) {
  if (query.isPending) return <LoadingState rows={loadingRows} />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} messages={errorMessages} />
  if (isEmpty?.(query.data)) return empty ?? null
  return children(query.data)
}

QueryState.propTypes = {
  query: PropTypes.shape({
    isPending: PropTypes.bool,
    isError: PropTypes.bool,
    error: PropTypes.object,
    data: PropTypes.any,
    refetch: PropTypes.func,
  }).isRequired,
  isEmpty: PropTypes.func,
  empty: PropTypes.node,
  loadingRows: PropTypes.number,
  errorMessages: PropTypes.object,
  children: PropTypes.func.isRequired,
}

/**
 * Comme QueryState, pour une page qui dépend de plusieurs requêtes :
 * chargement tant qu'une requête charge, erreur dès qu'une échoue (« Réessayer » les relance).
 * `children` reçoit le tableau des données, dans le même ordre que `queries`.
 */
export function QueriesState({ queries, loadingRows, children }) {
  const failed = queries.find((query) => query.isError)
  if (failed) return <ErrorState error={failed.error} onRetry={() => queries.forEach((query) => query.isError && query.refetch())} />
  if (queries.some((query) => query.isPending)) return <LoadingState rows={loadingRows} />
  return children(queries.map((query) => query.data))
}

QueriesState.propTypes = {
  queries: PropTypes.arrayOf(PropTypes.object).isRequired,
  loadingRows: PropTypes.number,
  children: PropTypes.func.isRequired,
}

/** Bandeau de message dans un formulaire (erreur ou succès). */
const ALERT_STYLES = {
  error: 'border-brand-100 bg-brand-50 text-brand-800',
  success: 'border-success-bg bg-success-bg text-success-fg',
  info: 'border-info-bg bg-info-bg text-info-fg',
}

export function Alert({ tone = 'error', children }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('rounded-lg border px-4 py-3 text-sm', ALERT_STYLES[tone])}>
      {children}
    </div>
  )
}

Alert.propTypes = {
  tone: PropTypes.oneOf(Object.keys(ALERT_STYLES)),
  children: PropTypes.node.isRequired,
}
