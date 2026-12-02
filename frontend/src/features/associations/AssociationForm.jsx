import PropTypes from 'prop-types'
import { useState } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { TextAreaField, TextField } from '../../components/ui/Fields'
import { Alert } from '../../components/ui/States'
import { errorMessage } from '../../lib/errors'
import { associationRules, email as emailRule, required, validate, validatePasswordPair } from '../../lib/validation'
import AssociationLogo, { DEFAULT_LOGO } from './AssociationLogo'

const EMPTY = { name: '', description: '', category: '', logoUrl: DEFAULT_LOGO }
const EMPTY_ACCOUNT = { name: '', email: '', password: '', passwordConfirm: '' }

/**
 * Formulaire d'une fiche d'association (nom, catégorie, description, logo) avec aperçu.
 * Utilisé pour le profil de l'association, l'inscription d'une association et l'administration.
 *
 * `onSubmit(payload, account)` peut renvoyer un message de succès à afficher.
 * Avec `withAccount` (inscription), le compte de la présidence est aussi demandé :
 * `account` vaut alors { name, email, password }.
 */
export default function AssociationForm({ initialValues, submitLabel, onSubmit, withAccount = false, apiMessages }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues })
  const [account, setAccount] = useState(EMPTY_ACCOUNT)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const setValue = (name) => (event) => setValues((previous) => ({ ...previous, [name]: event.target.value }))
  const setAccountValue = (name) => (event) => setAccount((previous) => ({ ...previous, [name]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values, associationRules)
    const accountErrors = withAccount ? { ...validate(account, { name: required, email: emailRule }), ...validatePasswordPair(account) } : {}
    Object.entries(accountErrors).forEach(([field, message]) => {
      nextErrors[`account.${field}`] = message
    })
    setErrors(nextErrors)
    setMessage(null)
    if (Object.keys(nextErrors).length > 0) return

    const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))
    setSubmitting(true)
    try {
      const success = await onSubmit(payload, withAccount ? { name: account.name.trim(), email: account.email.trim(), password: account.password } : undefined)
      if (success) setMessage({ tone: 'success', text: success })
    } catch (error) {
      setMessage({ tone: 'error', text: errorMessage(error, apiMessages) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        <Card className="flex flex-col gap-5 p-6 sm:p-8">
          <TextField label="Nom de l'association" required value={values.name} onChange={setValue('name')} error={errors.name} />
          <TextField label="Catégorie" required hint="Ex : Technique, Sport, Culture & Arts…" value={values.category} onChange={setValue('category')} error={errors.category} />
          <TextAreaField
            label="Description"
            required
            rows={6}
            hint="Présentez vos activités et ce que vous attendez des candidats."
            value={values.description}
            onChange={setValue('description')}
            error={errors.description}
          />
          <TextField
            label="Adresse du logo"
            type="url"
            required
            hint={`Lien vers une image. Utilisez ${DEFAULT_LOGO} pour afficher les initiales.`}
            value={values.logoUrl}
            onChange={setValue('logoUrl')}
            error={errors.logoUrl}
          />
        </Card>

        {withAccount && (
          <Card as="fieldset" className="flex flex-col gap-5 p-6 sm:p-8">
            <legend className="sr-only">Compte de la présidence</legend>
            <div>
              <p className="font-display text-xl font-semibold text-ink">Votre compte (présidence)</p>
              <p className="text-sm text-muted">Vous pourrez ensuite ajouter les membres de votre bureau.</p>
            </div>
            <TextField label="Votre nom" required autoComplete="name" value={account.name} onChange={setAccountValue('name')} error={errors['account.name']} />
            <TextField label="Email" type="email" required autoComplete="email" value={account.email} onChange={setAccountValue('email')} error={errors['account.email']} />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Mot de passe"
                type="password"
                required
                autoComplete="new-password"
                hint="Au moins 8 caractères."
                value={account.password}
                onChange={setAccountValue('password')}
                error={errors['account.password']}
              />
              <TextField
                label="Confirmer le mot de passe"
                type="password"
                required
                autoComplete="new-password"
                value={account.passwordConfirm}
                onChange={setAccountValue('passwordConfirm')}
                error={errors['account.passwordConfirm']}
              />
            </div>
          </Card>
        )}

        <div>
          <Button type="submit" size="lg" loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      </form>

      {/* Aperçu de la carte vue par les étudiants */}
      <Card as="aside" className="flex flex-col gap-4 p-6 lg:sticky lg:top-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Aperçu étudiant</p>
        <AssociationLogo key={values.logoUrl} association={{ name: values.name || '?', logoUrl: values.logoUrl }} />
        <p className="font-display text-xl font-semibold text-ink">{values.name || "Nom de l'association"}</p>
        <p className="line-clamp-4 text-sm text-muted">{values.description || 'Description'}</p>
        {values.category && (
          <Badge tone="brand" className="self-start">
            {values.category}
          </Badge>
        )}
      </Card>
    </div>
  )
}

AssociationForm.propTypes = {
  initialValues: PropTypes.shape({
    name: PropTypes.string,
    description: PropTypes.string,
    category: PropTypes.string,
    logoUrl: PropTypes.string,
  }),
  submitLabel: PropTypes.string.isRequired,
  onSubmit: PropTypes.func.isRequired,
  withAccount: PropTypes.bool,
  apiMessages: PropTypes.object,
}
