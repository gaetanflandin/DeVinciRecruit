import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../api/endpoints'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { TextField } from '../components/ui/Fields'
import PageHeader from '../components/ui/PageHeader'
import { Alert } from '../components/ui/States'
import { HOME_BY_ROLE, redirectAfterLogin, sessionFromUser } from '../features/session/auth'
import useSession from '../features/session/useSession'
import { errorMessage } from '../lib/errors'
import { email as emailRule, required, validate } from '../lib/validation'

const RULES = { email: emailRule, password: required }
const API_MESSAGES = { 401: 'Email ou mot de passe incorrect.' }

/** Connexion unique pour les étudiants, les bureaux d'association et l'administration. */
export default function LoginPage() {
  const { session, notice, signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  // Déjà connecté en arrivant sur la page (et non juste après la connexion, qui redirige elle-même)
  const [alreadySignedIn] = useState(Boolean(session))

  if (alreadySignedIn && session) return <Navigate to={HOME_BY_ROLE[session.role]} replace />

  const setValue = (name) => (event) => setValues((previous) => ({ ...previous, [name]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values, RULES)
    setErrors(nextErrors)
    setApiError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const response = await authApi.login({ email: values.email.trim(), password: values.password })
      signIn(response)
      navigate(redirectAfterLogin(sessionFromUser(response.user).role, location.state?.from), { replace: true })
    } catch (error) {
      setApiError(errorMessage(error, API_MESSAGES))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <PageHeader eyebrow="DeVinci Recruit" title="Connexion" description="Étudiants, bureaux d'association et administration." />

      <Card as="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6 sm:p-8">
        {notice && <Alert tone="info">{notice}</Alert>}
        {apiError && <Alert>{apiError}</Alert>}
        <TextField label="Email" type="email" autoComplete="email" required value={values.email} onChange={setValue('email')} error={errors.email} />
        <TextField label="Mot de passe" type="password" autoComplete="current-password" required value={values.password} onChange={setValue('password')} error={errors.password} />
        <Button type="submit" size="lg" loading={submitting}>
          Se connecter
        </Button>
      </Card>

      <div className="mt-6 flex flex-col gap-2 text-center text-sm text-muted">
        <p>
          Pas encore de compte ?{' '}
          <Link to="/inscription" state={location.state} className="font-medium text-brand-600 underline-offset-4 hover:underline">
            Créer un compte étudiant
          </Link>
        </p>
        <p>
          Vous représentez une association ?{' '}
          <Link to="/inscription/association" className="font-medium text-brand-600 underline-offset-4 hover:underline">
            Inscrire mon association
          </Link>
        </p>
        <p>Membre d&apos;un bureau : votre président·e crée votre compte.</p>
      </div>
    </div>
  )
}
