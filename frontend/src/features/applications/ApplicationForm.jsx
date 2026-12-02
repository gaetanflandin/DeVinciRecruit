import PropTypes from 'prop-types'
import { useState } from 'react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { TextAreaField, TextField } from '../../components/ui/Fields'
import { Alert } from '../../components/ui/States'
import { errorMessage } from '../../lib/errors'
import { MOTIVATION_MIN, applicationRules, validate, validateAnswers } from '../../lib/validation'
import QuestionField from './QuestionField'

const API_MESSAGES = {
  400: 'Certaines réponses sont invalides. Vérifiez le formulaire.',
  404: "L'association ou le formulaire n'existe plus.",
  409: 'Vous avez déjà candidaté à cette association avec cette adresse email.',
}

// Convertit une réponse saisie dans le bon type avant l'envoi
function toAnswerValue(field, value) {
  if (field.type === 'checkbox') return value === true
  if (field.type === 'number') return value === '' || value === undefined ? '' : Number(value)
  return value ?? ''
}

/**
 * Formulaire de candidature : champs fixes demandés par le backend
 * (filière, motivation, poste, disponibilités) + questions de l'association.
 * `onSubmit` reçoit { major, motivation, position?, availability?, answers } et renvoie une promesse.
 */
export default function ApplicationForm({ questions, initialValues, submitLabel, onSubmit }) {
  const [values, setValues] = useState({
    major: initialValues?.major ?? '',
    motivation: initialValues?.motivation ?? '',
    position: initialValues?.position ?? '',
    availability: initialValues?.availability ?? '',
  })
  const [answers, setAnswers] = useState(initialValues?.answers ?? {})
  const [errors, setErrors] = useState({})
  const [answerErrors, setAnswerErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const setValue = (name) => (event) => setValues((previous) => ({ ...previous, [name]: event.target.value }))
  const setAnswer = (name) => (value) => setAnswers((previous) => ({ ...previous, [name]: value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values, applicationRules)
    const nextAnswerErrors = validateAnswers(questions, answers)
    setErrors(nextErrors)
    setAnswerErrors(nextAnswerErrors)
    setApiError(null)
    if (Object.keys(nextErrors).length > 0 || Object.keys(nextAnswerErrors).length > 0) {
      setApiError('Certains champs sont à corriger.')
      return
    }

    // Le backend refuse un champ facultatif vide : on ne l'envoie que s'il est rempli
    const payload = { major: values.major.trim(), motivation: values.motivation.trim() }
    if (values.position.trim()) payload.position = values.position.trim()
    if (values.availability.trim()) payload.availability = values.availability.trim()
    if (questions.length > 0) payload.answers = questions.map((field) => ({ name: field.name, value: toAnswerValue(field, answers[field.name]) }))

    setSubmitting(true)
    try {
      await onSubmit(payload)
    } catch (error) {
      setApiError(errorMessage(error, API_MESSAGES))
      setSubmitting(false)
    }
  }

  const motivationLength = values.motivation.trim().length

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      {apiError && <Alert>{apiError}</Alert>}

      <Card as="fieldset" className="flex flex-col gap-5 p-6 sm:p-8">
        <legend className="sr-only">Votre candidature</legend>
        <h2 className="font-display text-xl font-semibold text-ink" aria-hidden="true">
          Votre candidature
        </h2>
        <TextField label="Filière / programme" required value={values.major} onChange={setValue('major')} error={errors.major} />
        <TextAreaField
          label="Pourquoi voulez-vous nous rejoindre ?"
          required
          rows={6}
          hint={`${motivationLength} / ${MOTIVATION_MIN} caractères minimum`}
          value={values.motivation}
          onChange={setValue('motivation')}
          error={errors.motivation}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Poste souhaité" hint="Facultatif" value={values.position} onChange={setValue('position')} />
          <TextField label="Vos disponibilités" hint="Facultatif — ex : mardi et jeudi soir" value={values.availability} onChange={setValue('availability')} />
        </div>
      </Card>

      {questions.length > 0 && (
        <Card as="fieldset" className="flex flex-col gap-5 p-6 sm:p-8">
          <legend className="sr-only">Questions de l&apos;association</legend>
          <h2 className="font-display text-xl font-semibold text-ink" aria-hidden="true">
            Questions de l&apos;association
          </h2>
          {questions.map((field) => (
            <QuestionField key={field.name} field={field} value={answers[field.name]} error={answerErrors[field.name]} onChange={setAnswer(field.name)} />
          ))}
        </Card>
      )}

      <div>
        <Button type="submit" size="lg" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

ApplicationForm.propTypes = {
  questions: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      type: PropTypes.string.isRequired,
    }),
  ).isRequired,
  initialValues: PropTypes.shape({
    major: PropTypes.string,
    motivation: PropTypes.string,
    position: PropTypes.string,
    availability: PropTypes.string,
    answers: PropTypes.object,
  }),
  submitLabel: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
}
