import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { authApi } from '../api/endpoints'
import PageHeader from '../components/ui/PageHeader'
import AssociationForm from '../features/associations/AssociationForm'
import { associationKeys } from '../features/associations/hooks'
import { HOME_BY_ROLE } from '../features/session/auth'
import useSession from '../features/session/useSession'

const API_MESSAGES = { 409: 'Un compte existe déjà avec cet email.' }

/**
 * Inscription d'une nouvelle association (SRS 3.1.3 : interface distincte de celle des étudiants).
 * La personne qui inscrit l'association en devient la présidence.
 */
export default function AssociationSignupPage() {
  const { session, signIn } = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [alreadySignedIn] = useState(Boolean(session))

  if (alreadySignedIn && session) return <Navigate to={HOME_BY_ROLE[session.role]} replace />

  async function handleSubmit(association, account) {
    const response = await authApi.registerAssociation({ association, ...account })
    queryClient.invalidateQueries({ queryKey: associationKeys.all })
    signIn(response)
    navigate('/asso', { replace: true })
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Espace association"
        title="Inscrire mon association"
        description={
          <>
            Créez la fiche de votre association : elle apparaîtra dans le catalogue consulté par les étudiants. Déjà inscrite ?{' '}
            <Link to="/connexion" className="font-medium text-brand-600 underline-offset-4 hover:underline">
              Connectez-vous
            </Link>
            .
          </>
        }
      />
      <AssociationForm submitLabel="Créer l'association" onSubmit={handleSubmit} withAccount apiMessages={API_MESSAGES} />
    </div>
  )
}
