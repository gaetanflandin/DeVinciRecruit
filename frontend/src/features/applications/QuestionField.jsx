import PropTypes from 'prop-types'
import { CheckboxField, SelectField, TextAreaField, TextField } from '../../components/ui/Fields'

/**
 * Affiche une question d'un formulaire d'association selon son type
 * (text, textarea, email, number, date, select, checkbox).
 */
export default function QuestionField({ field, value, error, onChange }) {
  const common = { label: field.label || field.name, required: Boolean(field.required), error }

  switch (field.type) {
    case 'textarea':
      return <TextAreaField {...common} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
    case 'select':
      return (
        <SelectField
          {...common}
          placeholder="Choisir…"
          options={(field.options ?? []).map((option) => ({ value: option, label: option }))}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
        />
      )
    case 'checkbox':
      return <CheckboxField {...common} checked={value === true} onChange={(event) => onChange(event.target.checked)} />
    case 'number':
    case 'email':
    case 'date':
      return <TextField {...common} type={field.type} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
    default:
      return <TextField {...common} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
  }
}

QuestionField.propTypes = {
  field: PropTypes.shape({
    name: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    label: PropTypes.string,
    required: PropTypes.bool,
    options: PropTypes.arrayOf(PropTypes.string),
  }).isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.bool]),
  error: PropTypes.string,
  onChange: PropTypes.func.isRequired,
}
