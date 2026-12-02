import { useNavigate, useParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, QueriesState } from '../../components/ui/States'
import { useApplications } from '../../features/applications/hooks'
import FormEditor from '../../features/forms/FormEditor'
import { useApplicationForm, useUpdateForm } from '../../features/forms/hooks'
import useSession from '../../features/session/useSession'

const NotFound = () => (
  <EmptyState
    title="Formulaire introuvable"
    description="Ce formulaire n'existe pas ou n'appartient pas à votre association."
    action={<Button to="/asso/formulaires">Mes formulaires</Button>}
    className="mx-auto max-w-xl"
  />
)

export default function FormEditPage() {
  const { id } = useParams()
  const { session } = useSession()
  const form = useApplicationForm(id)
  const applications = useApplications(session.associationId)
  const updateForm = useUpdateForm(id)
  const navigate = useNavigate()

  if (form.error?.status === 404) return <NotFound />

  async function handleSubmit(values) {
    await updateForm.mutateAsync({ ...values, associationId: session.associationId })
    navigate('/asso/formulaires')
  }

  return (
    <QueriesState queries={[form, applications]} loadingRows={4}>
      {([formData, applicationList]) =>
        formData.associationId !== session.associationId ? (
          <NotFound />
        ) : (
          <div>
            <PageHeader eyebrow={session.associationName} title="Modifier le formulaire" description={formData.title} />
            <FormEditor
              initialForm={formData}
              hasApplications={applicationList.some((application) => application.formId === formData.id)}
              submitLabel="Enregistrer les modifications"
              onSubmit={handleSubmit}
            />
          </div>
        )
      }
    </QueriesState>
  )
}
