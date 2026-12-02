import PropTypes from 'prop-types'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { EmptyState, QueryState } from '../components/ui/States'
import ApplicationForm from '../features/applications/ApplicationForm'
import { useCreateApplication, useMyApplications } from '../features/applications/hooks'
import AssociationLogo from '../features/associations/AssociationLogo'
import { useAssociation } from '../features/associations/hooks'
import { useApplicationForm } from '../features/forms/hooks'
import { FORM_STATUS, formStatus } from '../features/forms/status'
import useSession from '../features/session/useSession'
import { useStudent } from '../features/students/hooks'
import { formatDate, fullName, yearLabel } from '../lib/format'

// Récapitulatif affiché à côté du formulaire
function Summary({ association, form, student }) {
  return (
    <Card as="aside" className="flex flex-col gap-5 p-6 lg:sticky lg:top-24">
      <div className="flex items-center gap-3">
        <AssociationLogo association={association} size="sm" />
        <div>
          <p className="font-semibold text-ink">{association.name}</p>
          <p className="text-xs text-muted">{association.category}</p>
        </div>
      </div>
      <div className="border-t border-line pt-4 text-sm">
        <p className="font-medium text-ink">{form.title}</p>
        <p className="tabular text-muted">Clôture le {formatDate(form.closeDate)}</p>
      </div>
      <div className="border-t border-line pt-4 text-sm">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Vos informations</p>
        <p className="font-medium text-ink">{fullName(student)}</p>
        <p className="text-muted">{student.email}</p>
        <p className="text-muted">
          {student.program} · {yearLabel(student.year)}
        </p>
        <Link to="/etudiant/profil" className="mt-2 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
          Modifier mon profil
        </Link>
      </div>
    </Card>
  )
}

Summary.propTypes = {
  association: PropTypes.object.isRequired,
  form: PropTypes.object.isRequired,
  student: PropTypes.object.isRequired,
}

function ApplyContent({ form, student }) {
  const association = useAssociation(form.associationId)
  const myApplications = useMyApplications(student.email)
  const createApplication = useCreateApplication()
  const navigate = useNavigate()
  const status = formStatus(form)

  async function handleSubmit(payload) {
    await createApplication.mutateAsync({
      associationId: form.associationId,
      formId: form.id,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      year: student.year,
      ...payload,
    })
    navigate('/etudiant/candidatures', { state: { created: association.data?.name } })
  }

  return (
    <QueryState query={association}>
      {(associationData) => {
        const existing = myApplications.data?.find((application) => application.associationId === form.associationId)

        let body
        if (status !== 'open') {
          body = (
            <EmptyState
              title={status === 'upcoming' ? 'Les candidatures ne sont pas encore ouvertes' : 'Les candidatures sont closes'}
              description={`Ce formulaire est ouvert du ${formatDate(form.openDate)} au ${formatDate(form.closeDate)}.`}
              action={<Button to={`/associations/${form.associationId}`}>Voir l&apos;association</Button>}
            />
          )
        } else if (existing) {
          body = (
            <EmptyState
              title="Vous avez déjà candidaté"
              description={`Une candidature à ${associationData.name} existe déjà avec votre adresse email.`}
              action={<Button to="/etudiant/candidatures">Voir mes candidatures</Button>}
            />
          )
        } else {
          body = <ApplicationForm questions={form.fields} initialValues={{ major: student.program }} submitLabel="Envoyer ma candidature" onSubmit={handleSubmit} />
        }

        return (
          <>
            <PageHeader
              eyebrow="Candidature"
              title={form.title}
              description={
                <>
                  Pour <span className="font-medium text-ink">{associationData.name}</span>{' '}
                  <Badge tone={FORM_STATUS[status].tone} className="ml-1 align-middle">
                    {FORM_STATUS[status].label}
                  </Badge>
                </>
              }
            />
            <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
              <div>{body}</div>
              <Summary association={associationData} form={form} student={student} />
            </div>
          </>
        )
      }}
    </QueryState>
  )
}

ApplyContent.propTypes = {
  form: PropTypes.object.isRequired,
  student: PropTypes.object.isRequired,
}

export default function ApplyPage() {
  const { formId } = useParams()
  const { session } = useSession()
  const form = useApplicationForm(formId)
  const student = useStudent(session.studentId)

  if (form.error?.status === 404) {
    return (
      <EmptyState
        title="Formulaire introuvable"
        description="Ce formulaire de candidature n'existe pas ou a été supprimé."
        action={<Button to="/associations">Voir les associations</Button>}
        className="mx-auto max-w-xl"
      />
    )
  }

  return (
    <QueryState query={form} loadingRows={4}>
      {(formData) => <QueryState query={student}>{(studentData) => <ApplyContent form={formData} student={studentData} />}</QueryState>}
    </QueryState>
  )
}
