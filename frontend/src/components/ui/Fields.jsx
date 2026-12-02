import PropTypes from 'prop-types'
import { useId } from 'react'
import { cx } from '../../lib/format'

const controlClasses = (invalid) =>
  cx(
    'w-full rounded-lg border bg-surface px-3 text-ink placeholder:text-muted transition-colors [&[readonly]]:bg-paper [&[readonly]]:text-muted',
    'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-600',
    invalid ? 'border-brand-600' : 'border-line-strong hover:border-muted',
  )

/**
 * Libellé + contrôle + aide + message d'erreur, reliés pour les lecteurs d'écran.
 * `render` reçoit les attributs à poser sur le contrôle (id, aria-*).
 */
function Field({ label, hint, error, required, className, render }) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="ml-0.5 text-brand-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {render({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-brand-700">
          {error}
        </p>
      )}
    </div>
  )
}

Field.propTypes = {
  label: PropTypes.node.isRequired,
  hint: PropTypes.node,
  error: PropTypes.string,
  required: PropTypes.bool,
  className: PropTypes.string,
  render: PropTypes.func.isRequired,
}

export function TextField({ label, hint, error, required, className, ...inputProps }) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
      render={(a11y) => <input className={cx(controlClasses(error), 'h-10')} {...a11y} {...inputProps} />}
    />
  )
}

export function TextAreaField({ label, hint, error, required, className, rows = 5, ...inputProps }) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
      render={(a11y) => <textarea rows={rows} className={cx(controlClasses(error), 'py-2 leading-relaxed')} {...a11y} {...inputProps} />}
    />
  )
}

export function SelectField({ label, hint, error, required, className, options, placeholder, ...selectProps }) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
      render={(a11y) => (
        <select className={cx(controlClasses(error), 'h-10')} {...a11y} {...selectProps}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    />
  )
}

/** Case à cocher avec libellé cliquable et message d'erreur relié. */
export function CheckboxField({ label, error, required, className, ...inputProps }) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-ink">
        <input
          id={id}
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-brand-600"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          required={required}
          {...inputProps}
        />
        <span>
          {label}
          {required && (
            <span className="ml-0.5 text-brand-600" aria-hidden="true">
              *
            </span>
          )}
        </span>
      </label>
      {error && (
        <p id={errorId} className="text-xs font-medium text-brand-700">
          {error}
        </p>
      )}
    </div>
  )
}

const fieldPropTypes = {
  label: PropTypes.node.isRequired,
  hint: PropTypes.node,
  error: PropTypes.string,
  required: PropTypes.bool,
  className: PropTypes.string,
}

TextField.propTypes = fieldPropTypes
CheckboxField.propTypes = fieldPropTypes
TextAreaField.propTypes = { ...fieldPropTypes, rows: PropTypes.number }
SelectField.propTypes = {
  ...fieldPropTypes,
  placeholder: PropTypes.string,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      label: PropTypes.string.isRequired,
    }),
  ).isRequired,
}
