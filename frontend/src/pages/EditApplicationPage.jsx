import PropTypes from 'prop-types'
import { useNavigate, useParams } from 'react-router-dom'
import Button from '../components/ui/Button'
import PageHeader from '../components/ui/PageHeader'
import { EmptyState, QueryState } from '../components/ui/States'
import ApplicationForm from '../features/applications/ApplicationForm'
import { useApplication, useUpdateApplication } from '../features/applications/hooks'
import { isEditable, statusOf } from '../features/applications/status'
import { useApplicationForm } from '../features/forms/hooks'
import useSession from '../features/session/useSession'
import { useStudent } from '../features/students/hooks'

const NotFound = () => (
  <EmptyState
    title="Candidature introuvable"
    description="Cette candidature n'existe pas ou ne vous appartient pas."
    action={<Button to="/etudiant/candidatures">Mes candidatures</Button>}
    className="mx-auto max-w-xl"
  />
)

function EditContent({ application }) {
  const form = useApplicationForm(application.formId)
  const updateApplication = useUpdateApplication(application.id)
  const navigate = useNavigate()

  if (!isEditable(application)) {
    return (
      <EmptyState
        title="Cette candidature ne peut plus être modifiée"
        description={`Elle est au statut « ${statusOf(application).label} » : l'association l'a déjà prise en charge.`}
        action={<Button to="/etudiant/candidatures">Mes candidatures</Button>}
        className="mx-auto max-w-xl"
      />
    )
  }

  async function handleSubmit(payload) {
    await updateApplication.mutateAsync(payload)
    navigate('/etudiant/candidatures')
  }

  // Réponses existantes, indexées par nom de question
  const answers = Object.fromEntries((application.answers ?? []).map((answer) => [answer.name, answer.value]))
  const initialValues = {
    major: application.major,
    motivation: application.motivation,
    position: application.position ?? '',
    availability: application.availability ?? '',
    answers,
  }

  const content = (questions) => (
    <>
      <PageHeader eyebrow="Modifier ma candidature" title={application.associationName} description="Vos modifications remplacent la version envoyée." />
      <div className="max-w-3xl">
        <ApplicationForm questions={questions} initialValues={initialValues} submitLabel="Enregistrer les modifications" onSubmit={handleSubmit} />
      </div>
    </>
  )

  // Candidature sans formulaire lié : seulement les champs fixes
  if (!application.formId) return content([])

  return <QueryState query={form}>{(formData) => content(formData.fields)}</QueryState>
}

EditContent.propTypes = { application: PropTypes.object.isRequired }

export default function EditApplicationPage() {
  const { id } = useParams()
  const { session } = useSession()
  const student = useStudent(session.studentId)
  const application = useApplication(id)

  if (application.error?.status === 404) return <NotFound />

  return (
    <QueryState query={student} loadingRows={4}>
      {(studentData) => (
        <QueryState query={application} loadingRows={4}>
          {/* Une candidature est à l'étudiant si elle porte son email */}
          {(data) => (data.email === studentData.email.toLowerCase() ? <EditContent application={data} /> : <NotFound />)}
        </QueryState>
      )}
    </QueryState>
  )
}
