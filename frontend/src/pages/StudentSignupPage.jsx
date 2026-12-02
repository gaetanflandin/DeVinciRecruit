import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../api/endpoints'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { HOME_BY_ROLE, redirectAfterLogin } from '../features/session/auth'
import useSession from '../features/session/useSession'
import StudentForm from '../features/students/StudentForm'

export default function StudentSignupPage() {
  const { session, signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [alreadySignedIn] = useState(Boolean(session))

  if (alreadySignedIn && session) return <Navigate to={HOME_BY_ROLE[session.role]} replace />

  async function handleSubmit(values) {
    signIn(await authApi.registerStudent(values))
    // Retour à la page demandée avant l'inscription (ex : un formulaire de candidature)
    navigate(redirectAfterLogin('student', location.state?.from), { replace: true })
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow="Espace étudiant"
        title="Créer mon compte"
        documentTitle="Créer un compte étudiant"
        description={
          <>
            Ces informations seront reprises dans vos candidatures. Déjà inscrit ?{' '}
            <Link to="/connexion" state={location.state} className="font-medium text-brand-600 underline-offset-4 hover:underline">
              Connectez-vous
            </Link>
            .
          </>
        }
      />
      <Card className="p-6 sm:p-8">
        <StudentForm mode="signup" submitLabel="Créer mon compte" onSubmit={handleSubmit} />
      </Card>
    </div>
  )
}
