import { useState } from 'react'
import { authApi } from '../api/endpoints'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { TextField } from '../components/ui/Fields'
import PageHeader from '../components/ui/PageHeader'
import { Alert } from '../components/ui/States'
import useSession from '../features/session/useSession'
import { errorMessage } from '../lib/errors'
import { required, validatePasswordPair } from '../lib/validation'

const EMPTY = { currentPassword: '', newPassword: '', passwordConfirm: '' }
const ROLE_LABELS = { student: 'Étudiant·e', association: 'Bureau d’association', admin: 'Administration' }

/** Compte de l'utilisateur connecté : identifiant et changement de mot de passe. */
export default function AccountPage() {
  const { session } = useSession()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const setValue = (name) => (event) => setValues((previous) => ({ ...previous, [name]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = { ...(required(values.currentPassword) ? { currentPassword: required(values.currentPassword) } : {}), ...validatePasswordPair(values, 'newPassword') }
    setErrors(nextErrors)
    setMessage(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await authApi.changePassword(values.currentPassword, values.newPassword)
      setValues(EMPTY)
      setMessage({ tone: 'success', text: 'Votre mot de passe a été modifié.' })
    } catch (error) {
      setMessage({ tone: 'error', text: errorMessage(error, { 400: 'Le mot de passe actuel est incorrect.' }) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader eyebrow={ROLE_LABELS[session.role]} title="Mon compte" description={`Vous êtes connecté·e avec ${session.email}.`} />
      <Card as="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6 sm:p-8" aria-labelledby="changer-mdp">
        <h2 id="changer-mdp" className="text-xl font-semibold text-ink">
          Changer de mot de passe
        </h2>
        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        <TextField
          label="Mot de passe actuel"
          type="password"
          autoComplete="current-password"
          required
          value={values.currentPassword}
          onChange={setValue('currentPassword')}
          error={errors.currentPassword}
        />
        <TextField
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          required
          hint="Au moins 8 caractères."
          value={values.newPassword}
          onChange={setValue('newPassword')}
          error={errors.newPassword}
        />
        <TextField
          label="Confirmer le nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          required
          value={values.passwordConfirm}
          onChange={setValue('passwordConfirm')}
          error={errors.passwordConfirm}
        />
        <div>
          <Button type="submit" loading={submitting}>
            Enregistrer
          </Button>
        </div>
      </Card>
    </div>
  )
}
