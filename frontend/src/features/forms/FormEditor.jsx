import PropTypes from 'prop-types'
import { useState } from 'react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import { CheckboxField, SelectField, TextAreaField, TextField } from '../../components/ui/Fields'
import { Alert } from '../../components/ui/States'
import { errorMessage } from '../../lib/errors'
import { validateFormDefinition } from '../../lib/validation'
import QuestionField from '../applications/QuestionField'

const FIELD_TYPES = [
  { value: 'text', label: 'Texte court' },
  { value: 'textarea', label: 'Texte long' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Nombre' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Liste de choix' },
  { value: 'checkbox', label: 'Case à cocher' },
]

const API_MESSAGES = {
  400: 'Le formulaire est invalide. Vérifiez les dates et les questions.',
  404: "L'association ou le formulaire n'existe plus.",
  409: 'Ce formulaire a déjà reçu des candidatures : il ne peut pas changer d’association.',
}

let nextKey = 0
const newKey = () => `q${++nextKey}`

const emptyQuestion = () => ({ key: newKey(), name: '', label: '', type: 'text', required: false, options: [] })

// Questions d'un modèle → questions de l'éditeur (le nom technique est donné à l'envoi)
const questionsFromTemplate = (template) =>
  template.fields.map((field) => ({ key: newKey(), name: '', label: field.label, type: field.type, required: field.required, options: field.options ?? [] }))

/**
 * Choix d'un modèle de questions (uniquement à la création).
 * Si des questions ont déjà été saisies, une confirmation est demandée avant de les remplacer.
 */
function TemplatePicker({ templates, hasContent, onApply }) {
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  const template = templates.find((item) => item.id === templateId)
  const apply = () => template && onApply(template)

  return (
    <Card className="flex flex-col gap-4 p-6">
      <div>
        <h2 className="text-xl font-semibold text-ink">Partir d&apos;un modèle</h2>
        <p className="text-sm text-muted">Préremplissez les questions, puis adaptez-les à votre association.</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SelectField
          label="Modèle"
          className="flex-1"
          options={templates.map((item) => ({ value: item.id, label: item.name }))}
          value={templateId}
          onChange={(event) => setTemplateId(event.target.value)}
        />
        {hasContent ? (
          <ConfirmButton
            variant="secondary"
            title="Remplacer les questions ?"
            description="Les questions déjà saisies seront remplacées par celles du modèle."
            confirmLabel="Remplacer"
            onConfirm={apply}
          >
            Utiliser ce modèle
          </ConfirmButton>
        ) : (
          <Button variant="secondary" onClick={apply}>
            Utiliser ce modèle
          </Button>
        )}
      </div>
      {template?.description && <p className="text-sm text-muted">{template.description}</p>}
    </Card>
  )
}

TemplatePicker.propTypes = {
  templates: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired, description: PropTypes.string })).isRequired,
  hasContent: PropTypes.bool.isRequired,
  onApply: PropTypes.func.isRequired,
}

// "Pourquoi nous rejoindre ?" → "pourquoi_nous_rejoindre"
const slugify = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'question'

/**
 * Donne un nom technique à chaque question. Les questions existantes gardent
 * leur nom (les réponses déjà envoyées y font référence).
 */
function withNames(fields) {
  const used = new Set(fields.map((field) => field.name).filter(Boolean))
  return fields.map((field) => {
    if (field.name) return field
    const base = slugify(field.label)
    let name = base
    for (let index = 2; used.has(name); index++) name = `${base}_${index}`
    used.add(name)
    return { ...field, name }
  })
}

function QuestionEditor({ question, index, count, error, onChange, onMove, onRemove }) {
  const update = (changes) => onChange({ ...question, ...changes })

  return (
    <Card as="li" className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="tabular text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Question {String(index + 1).padStart(2, '0')}</p>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Monter la question ${index + 1}`}>
            ↑
          </Button>
          <Button variant="ghost" size="sm" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Descendre la question ${index + 1}`}>
            ↓
          </Button>
          <Button variant="ghost" size="sm" onClick={onRemove} aria-label={`Supprimer la question ${index + 1}`}>
            Supprimer
          </Button>
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <TextField label="Libellé de la question" required value={question.label} onChange={(event) => update({ label: event.target.value })} />
        <SelectField label="Type de réponse" options={FIELD_TYPES} value={question.type} onChange={(event) => update({ type: event.target.value })} />
      </div>

      {question.type === 'select' && (
        <TextAreaField
          label="Options"
          required
          rows={3}
          hint="Une option par ligne."
          value={question.options.join('\n')}
          onChange={(event) => update({ options: event.target.value.split('\n').map((option) => option.trimStart()) })}
        />
      )}

      <CheckboxField label="Réponse obligatoire" checked={question.required} onChange={(event) => update({ required: event.target.checked })} />
    </Card>
  )
}

QuestionEditor.propTypes = {
  question: PropTypes.object.isRequired,
  index: PropTypes.number.isRequired,
  count: PropTypes.number.isRequired,
  error: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
}

/**
 * Éditeur de formulaire de candidature (création et modification).
 * `onSubmit` reçoit { title, openDate, closeDate, fields } au format du backend.
 */
export default function FormEditor({ initialForm, hasApplications, submitLabel, onSubmit, templates }) {
  const [title, setTitle] = useState(initialForm?.title ?? '')
  const [openDate, setOpenDate] = useState(initialForm?.openDate?.slice(0, 10) ?? '')
  const [closeDate, setCloseDate] = useState(initialForm?.closeDate?.slice(0, 10) ?? '')
  const [questions, setQuestions] = useState(() =>
    initialForm
      ? initialForm.fields.map((field) => ({ key: newKey(), name: field.name, label: field.label ?? field.name, type: field.type, required: Boolean(field.required), options: field.options ?? [] }))
      : [emptyQuestion()],
  )
  const [errors, setErrors] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const updateQuestion = (key, next) => setQuestions((list) => list.map((question) => (question.key === key ? next : question)))
  const removeQuestion = (key) => setQuestions((list) => list.filter((question) => question.key !== key))
  const moveQuestion = (index, delta) =>
    setQuestions((list) => {
      const next = [...list]
      ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
      return next
    })

  async function handleSubmit(event) {
    event.preventDefault()
    // Options nettoyées : sans lignes vides
    const cleaned = questions.map((question) => ({ ...question, options: question.options.map((option) => option.trim()).filter(Boolean) }))
    const result = validateFormDefinition({ title, openDate, closeDate, fields: cleaned })
    setErrors(result.errors)
    setFieldErrors(result.fieldErrors)
    setApiError(null)
    if (Object.keys(result.errors).length > 0 || Object.keys(result.fieldErrors).length > 0) {
      setApiError('Certains champs sont à corriger.')
      return
    }

    const fields = withNames(cleaned).map((question) => ({
      name: question.name,
      type: question.type,
      label: question.label.trim(),
      required: question.required,
      ...(question.type === 'select' ? { options: question.options } : {}),
    }))

    setSubmitting(true)
    try {
      await onSubmit({ title: title.trim(), openDate, closeDate, fields })
    } catch (error) {
      setApiError(errorMessage(error, API_MESSAGES))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="flex flex-col gap-6">
        {apiError && <Alert>{apiError}</Alert>}
        {hasApplications && (
          <Alert tone="info">
            Ce formulaire a déjà reçu des candidatures. Les réponses envoyées restent liées aux questions existantes : évitez de supprimer ou de renommer des questions.
          </Alert>
        )}

        {templates && (
          <TemplatePicker
            templates={templates}
            hasContent={questions.some((question) => question.label.trim())}
            onApply={(template) => {
              setQuestions(questionsFromTemplate(template))
              setFieldErrors({})
            }}
          />
        )}

        <Card className="flex flex-col gap-5 p-6">
          <TextField label="Titre de la campagne" required placeholder="Recrutement 2026-2027" value={title} onChange={(event) => setTitle(event.target.value)} error={errors.title} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Ouverture" type="date" required value={openDate} onChange={(event) => setOpenDate(event.target.value)} error={errors.openDate} />
            <TextField label="Clôture" type="date" required value={closeDate} onChange={(event) => setCloseDate(event.target.value)} error={errors.closeDate} />
          </div>
        </Card>

        <section aria-labelledby="questions" className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="questions" className="text-2xl font-semibold text-ink">
                Questions
              </h2>
              <p className="text-sm text-muted">Le nom, l&apos;email, l&apos;année, la filière et la motivation sont déjà demandés à chaque candidat.</p>
            </div>
          </div>
          {errors.fields && <Alert>{errors.fields}</Alert>}
          <ol className="flex flex-col gap-3">
            {questions.map((question, index) => (
              <QuestionEditor
                key={question.key}
                question={question}
                index={index}
                count={questions.length}
                error={fieldErrors[question.key]}
                onChange={(next) => updateQuestion(question.key, next)}
                onMove={(delta) => moveQuestion(index, delta)}
                onRemove={() => removeQuestion(question.key)}
              />
            ))}
          </ol>
          <Button variant="secondary" className="self-start" onClick={() => setQuestions((list) => [...list, emptyQuestion()])}>
            + Ajouter une question
          </Button>
        </section>

        <div>
          <Button type="submit" size="lg" loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      </div>

      {/* Aperçu de ce que verra le candidat */}
      <Card as="aside" aria-labelledby="apercu" className="flex flex-col gap-4 p-6 lg:sticky lg:top-24">
        <p id="apercu" className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
          Aperçu candidat
        </p>
        <p className="font-display text-xl font-semibold text-ink">{title.trim() || 'Titre de la campagne'}</p>
        <div inert className="flex flex-col gap-4 opacity-90">
          {questions.filter((question) => question.label.trim()).length === 0 ? (
            <p className="text-sm text-muted">Les questions apparaîtront ici.</p>
          ) : (
            questions
              .filter((question) => question.label.trim())
              .map((question) => (
                <QuestionField
                  key={question.key}
                  field={{ ...question, name: question.key, options: question.options.filter((option) => option.trim()) }}
                  value={question.type === 'checkbox' ? false : ''}
                  onChange={() => {}}
                />
              ))
          )}
        </div>
      </Card>
    </form>
  )
}

FormEditor.propTypes = {
  initialForm: PropTypes.shape({
    title: PropTypes.string,
    openDate: PropTypes.string,
    closeDate: PropTypes.string,
    fields: PropTypes.array,
  }),
  hasApplications: PropTypes.bool,
  submitLabel: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
  // Modèles proposés (création uniquement), voir features/forms/templates.js
  templates: PropTypes.array,
}
